import { Capacitor } from "@capacitor/core";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getRedirectResult,
  isSignInWithEmailLink,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  signInWithCredential,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { firebaseAuth, firebaseFunctions, firestore, googleProvider } from "../firebase";
import { FIREBASE_ENV } from "../../config/env";
import { DEFAULT_STORE_KEYS } from "../../constants/app";
import type { Employee } from "../../types/auth.types";

const profile = (id: string, data: Omit<Employee, "id">): Employee => ({ id, ...data });

async function syncUserClaims(firebaseUser: User): Promise<void> {
  // Claims sync is optional. The free-plan app uses users/{uid}.role in
  // Firestore, so login must not call an unavailable Cloud Function.
  void firebaseUser;
}

async function ensureUserProfile(
  firebaseUser: User,
  fallbackName?: string
): Promise<Employee> {
  const userRef = doc(firestore, "users", firebaseUser.uid);
  const snapshot = await getDoc(userRef);

  if (snapshot.exists()) {
    const data = snapshot.data() as Omit<Employee, "id">;
    if (data.isActive === false) {
      await signOut(firebaseAuth);
      const err = new Error("Your account has been deactivated. Contact your administrator.");
      (err as Error & { code: string }).code = "auth/account-disabled";
      throw err;
    }
    await setDoc(
      userRef,
      {
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        ...(firebaseUser.photoURL && !data.photoUrl ? { photoUrl: firebaseUser.photoURL } : {}),
      },
      { merge: true }
    );
    await syncUserClaims(firebaseUser);
    return profile(firebaseUser.uid, {
      ...data,
      email: data.email || firebaseUser.email || "",
      name: data.name || firebaseUser.displayName || fallbackName || "User",
      role: data.role || "employee",
      isActive: true,
    });
  }

  // New self-registered users ALWAYS start as role: "employee", isActive: true.
  const newUser: Employee = {
    id: firebaseUser.uid,
    name:
      fallbackName?.trim() ||
      firebaseUser.displayName?.trim() ||
      firebaseUser.email?.split("@")[0] ||
      "User",
    email: (firebaseUser.email || "").trim().toLowerCase(),
    role: "employee",
    managerId: null,
    isActive: true,
    ...(firebaseUser.photoURL ? { photoUrl: firebaseUser.photoURL } : {}),
  };

  await setDoc(userRef, {
    ...newUser,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
  });
  await syncUserClaims(firebaseUser);
  return newUser;
}

export const authService = {
  async signInWithGoogle(): Promise<Employee | null> {
    if (Capacitor.isNativePlatform()) {
      const result = await FirebaseAuthentication.signInWithGoogle();
      const idToken = result.credential?.idToken;
      if (!idToken) {
        throw new Error(
          "Google Sign-In did not return an ID token. Ensure google-services.json and your Android SHA-1 are configured in Firebase."
        );
      }
      const credential = GoogleAuthProvider.credential(idToken);
      const userCredential = await signInWithCredential(firebaseAuth, credential);
      return await ensureUserProfile(userCredential.user);
    }
    try {
      const credential = await signInWithPopup(firebaseAuth, googleProvider);
      return await ensureUserProfile(credential.user);
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        await signInWithRedirect(firebaseAuth, googleProvider);
        return null;
      }
      throw error;
    }
  },

  async completeGoogleRedirect(): Promise<Employee | null> {
    if (Capacitor.isNativePlatform()) return null;
    const result = await getRedirectResult(firebaseAuth);
    if (!result?.user) return null;
    return ensureUserProfile(result.user);
  },

  async sendEmailLink(email: string, name: string) {
    const normalizedEmail = email.trim().toLowerCase();
    localStorage.setItem(DEFAULT_STORE_KEYS.emailForSignIn, normalizedEmail);
    localStorage.setItem(
      DEFAULT_STORE_KEYS.pendingProfile,
      JSON.stringify({ name: name.trim() || normalizedEmail.split("@")[0] })
    );
    const continueUrl =
      Capacitor.isNativePlatform() && FIREBASE_ENV.authDomain
        ? `https://${FIREBASE_ENV.authDomain}/login`
        : `${window.location.origin}/login`;
    try {
      await sendSignInLinkToEmail(firebaseAuth, normalizedEmail, {
        url: continueUrl,
        handleCodeInApp: true,
      });
    } catch (error) {
      const code = (error as { code?: string }).code ?? "";
      if (
        code === "auth/operation-not-allowed" ||
        code === "auth/quota-exceeded" ||
        code === "auth/too-many-requests"
      ) {
        const err = new Error(
          "Email link sign-in is currently under construction. Please use 'Continue with Google' to sign in."
        ) as Error & { code?: string };
        err.code = "auth/email-link-under-construction";
        throw err;
      }
      throw error;
    }
  },

  async completeEmailLink(): Promise<Employee | null> {
    if (!isSignInWithEmailLink(firebaseAuth, window.location.href)) return null;
    const email = localStorage.getItem(DEFAULT_STORE_KEYS.emailForSignIn);
    if (!email) {
      throw new Error("Open the sign-in link on the same device where you requested it.");
    }
    const credential = await signInWithEmailLink(firebaseAuth, email, window.location.href);
    const pending = JSON.parse(localStorage.getItem(DEFAULT_STORE_KEYS.pendingProfile) || "{}") as {
      name?: string;
    };
    const user = await ensureUserProfile(credential.user, pending.name);
    localStorage.removeItem(DEFAULT_STORE_KEYS.emailForSignIn);
    localStorage.removeItem(DEFAULT_STORE_KEYS.pendingProfile);
    window.history.replaceState({}, document.title, "/login");
    return user;
  },

  async requestOtp(email: string, name?: string) {
    const call = httpsCallable<{ email: string; name?: string }, { success: boolean }>(
      firebaseFunctions,
      "requestEmailOtp"
    );
    return (await call({ email, name })).data;
  },

  async verifyOtp(email: string, otp: string) {
    const call = httpsCallable<{ email: string; otp: string }, { token: string }>(
      firebaseFunctions,
      "verifyEmailOtp"
    );
    const result = (await call({ email, otp })).data;
    await signInWithCustomToken(firebaseAuth, result.token);
    return authService.me();
  },

  async login(email: string, password: string) {
    const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
    if (!credential.user.emailVerified) {
      await sendEmailVerification(credential.user, {
        url: `${window.location.origin}/login`,
        handleCodeInApp: true,
      });
      await signOut(firebaseAuth);
      const error = new Error("Please verify your email first. A verification link has been sent.");
      (error as Error & { code: string }).code = "auth/email-not-verified";
      throw error;
    }
    const user = await ensureUserProfile(credential.user);
    return { user, token: "firebase" };
  },

  async register(name: string, email: string, password: string) {
    const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    const user: Employee = {
      id: credential.user.uid,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: "employee",
      managerId: null,
      isActive: true,
    };
    await setDoc(doc(firestore, "users", credential.user.uid), {
      ...user,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await sendEmailVerification(credential.user, {
      url: `${window.location.origin}/login`,
      handleCodeInApp: true,
    });
    await signOut(firebaseAuth);
    return { user, token: "firebase" };
  },

  async me(): Promise<Employee> {
    const current = firebaseAuth.currentUser;
    if (!current) throw new Error("No active session");
    return ensureUserProfile(current);
  },

  logout: async () => {
    if (Capacitor.isNativePlatform()) {
      await FirebaseAuthentication.signOut().catch(() => {});
    }
    await signOut(firebaseAuth);
  },
  resetPassword: (email: string) => sendPasswordResetEmail(firebaseAuth, email),
};
