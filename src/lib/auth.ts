import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, userAc } from "better-auth/plugins/admin/access";
import { db, schema } from "@/db";
import { sendMail } from "@/lib/mail";
import { getSettings } from "@/lib/settings";

// Roller: moderatörün Better Auth kullanıcı yönetimi yetkisi yoktur; uygulama izinleri src/lib/session.ts içinde.
const ac = createAccessControl(defaultStatements);
const roles = {
  admin: ac.newRole(adminAc.statements),
  moderator: ac.newRole(userAc.statements),
  user: ac.newRole(userAc.statements),
};

const appUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export const auth = betterAuth({
  baseURL: appUrl,
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "Şifre sıfırlama",
        body: `Merhaba ${user.name},\n\nŞifrenizi sıfırlamak için bağlantıya tıklayın (1 saat geçerli):\n${url}\n\nBu isteği siz yapmadıysanız bu e-postayı yok sayın.`,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "E-posta adresinizi doğrulayın",
        body: `Merhaba ${user.name},\n\nHesabınızı etkinleştirmek için bağlantıya tıklayın:\n${url}`,
      });
    },
  },
  user: {
    deleteUser: { enabled: true },
    changeEmail: {
      enabled: true,
      sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
        await sendMail({
          to: user.email,
          subject: "E-posta değişikliğini onaylayın",
          body: `Hesabınızın e-postası ${newEmail} olarak değiştirilmek isteniyor. Onaylamak için:\n${url}`,
        });
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 gün
    updateAge: 60 * 60 * 24,
  },
  rateLimit: { enabled: true, window: 60, max: 100 },
  databaseHooks: {
    user: {
      create: {
        before: async (u) => {
          const settings = await getSettings();
          if (!settings.registrationOpen) return false; // kayıt kapalıysa reddet
          return { data: u };
        },
      },
    },
  },
  plugins: [
    admin({
      ac,
      roles,
      defaultRole: "user",
      adminRoles: ["admin"],
      bannedUserMessage: "Hesabınız askıya alınmış. Ayrıntı için yöneticiyle iletişime geçin.",
    }),
    nextCookies(), // her zaman son eklenti
  ],
});

export type Session = typeof auth.$Infer.Session;
