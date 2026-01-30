import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

// Log environment variable status (without values)
console.log("NextAuth Configuration Check:", {
  hasGoogleId: !!process.env.GOOGLE_CLIENT_ID,
  hasGoogleSecret: !!process.env.GOOGLE_CLIENT_SECRET,
  hasNextAuthUrl: !!process.env.NEXTAUTH_URL,
  hasNextAuthSecret: !!process.env.NEXTAUTH_SECRET,
  nodeEnv: process.env.NODE_ENV,
});

// Force recompile after schema update
export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  debug: process.env.NODE_ENV === "development",
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      allowDangerousEmailAccountMerging: true,
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          image: profile.picture,
          role: "ADMIN", // Default role changed to ADMIN
        };
      },
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        console.log("Authorize attempt for:", credentials?.email);
        
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await prisma.user.findFirst({
          where: { 
            email: {
              equals: credentials.email,
              mode: 'insensitive'
            }
          },
          include: {
            companies: {
              include: {
                company: true
              }
            },
            subscription: true
          }
        });

        console.log("User query result:", JSON.stringify(user, null, 2));

        if (!user || !user.password) {
          console.log("User not found or no password:", credentials.email);
          return null;
        }

        console.log("User found, comparing password...");
        const isValid = await bcrypt.compare(credentials.password, user.password);
        console.log("Password isValid:", isValid);

        if (!isValid) {
          console.log("Invalid password for:", credentials.email);
          return null;
        }

        console.log("Login success for:", credentials.email);

        const activeCompanyId = user.activeCompanyId || user.companies[0]?.companyId;
        const activeCompanyRelation = user.companies.find(c => c.companyId === activeCompanyId);
        const hasGlobalAccess = user.role === "SUPER_ADMIN" || user.companies.some(c => c.canManageCompany);
        
        return {
          id: user.id,
          email: user.email as string,
          name: user.name,
          role: user.role,
          activeCompanyId: activeCompanyId || null,
          companyName: activeCompanyRelation?.company?.name || null,
          companyLimit: user.subscription?.companyLimit || 100,
          permissions: {
            role: hasGlobalAccess ? "ADMIN" : (activeCompanyRelation?.role || "VIEWER"),
            canAdd: hasGlobalAccess || (activeCompanyRelation?.canAdd ?? false),
            canEdit: hasGlobalAccess || (activeCompanyRelation?.canEdit ?? false),
            canDelete: hasGlobalAccess || (activeCompanyRelation?.canDelete ?? false),
            canManageCompany: hasGlobalAccess || (activeCompanyRelation?.canManageCompany ?? false),
            menuAccess: activeCompanyRelation?.menuAccess as string[] | null,
          }
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      console.log("SignIn Callback:", { provider: account?.provider, email: user.email });
      if (account?.provider === "google") {
        if (!user.email) {
          console.error("Google login failed: No email provided");
          return false;
        }

        try {
          console.log(`[Google SignIn] Step 1: Searching for user ${user.email}`);
          // Use findFirst with insensitive mode for email to prevent case-sensitivity issues
          let dbUser = await prisma.user.findFirst({
            where: { 
              email: {
                equals: user.email,
                mode: 'insensitive'
              }
            },
            include: { 
              companies: {
                include: { company: true }
              } 
            }
          });

          if (!dbUser) {
            console.log(`[Google SignIn] Step 2: User not found, creating new user for ${user.email}`);
            try {
              dbUser = await prisma.user.create({
                data: {
                  email: user.email,
                  name: user.name,
                  role: "ADMIN",
                },
                include: { 
                  companies: {
                    include: { company: true }
                  } 
                }
              });
              console.log("[Google SignIn] Step 2a: New user created successfully");
            } catch (createError) {
              console.error("[Google SignIn] ERROR creating user:", createError);
              throw createError;
            }
          } else {
            console.log(`[Google SignIn] Step 2: User found (ID: ${dbUser.id})`);
          }

          if (!dbUser) {
            console.error("[Google SignIn] FATAL: Failed to find or create user - dbUser is null");
            return false;
          }

          console.log(`[Google SignIn] Step 3: Checking companies for user. Count: ${dbUser.companies.length}`);

          // Check if user has any company
          if (dbUser.companies.length === 0) {
            console.log("[Google SignIn] Step 4: No companies, checking personnel table...");
            // Check if this email exists in Personnel table
            const existingPersonnel = await prisma.personnel.findFirst({
              where: { 
                email: {
                  equals: user.email,
                  mode: 'insensitive'
                }
              },
              include: { company: true }
            });

            if (existingPersonnel) {
              console.log(`[Google SignIn] Step 5a: Linking user to company ${existingPersonnel.companyId} from personnel record`);
              try {
                await prisma.companyUser.create({
                  data: {
                    userId: dbUser.id,
                    companyId: existingPersonnel.companyId,
                    role: "VIEWER",
                    canAdd: false,
                    canEdit: false,
                    canDelete: false,
                    canManageCompany: false,
                  }
                });

                // Set as active company
                await prisma.user.update({
                  where: { id: dbUser.id },
                  data: { activeCompanyId: existingPersonnel.companyId }
                });
                console.log("[Google SignIn] Linked to personnel company successfully");
              } catch (linkError) {
                console.error("[Google SignIn] ERROR linking user to personnel company:", linkError);
                throw linkError;
              }
            } else {
              console.log("[Google SignIn] Step 5b: No personnel record found, creating default company...");
              try {
                const company = await prisma.company.create({
                  data: {
                    name: `${user.name || 'Yeni Kullanıcı'} Şirketi`,
                    users: {
                      create: {
                        userId: dbUser.id,
                        role: "OWNER",
                        canAdd: true,
                        canEdit: true,
                        canDelete: true,
                      }
                    }
                  }
                });
                
                // Set as active company
                await prisma.user.update({
                  where: { id: dbUser.id },
                  data: { activeCompanyId: company.id }
                });
                console.log(`[Google SignIn] Default company created successfully: ${company.id}`);
              } catch (companyError) {
                console.error("[Google SignIn] ERROR creating default company:", companyError);
                throw companyError;
              }
            }
          } else if (!dbUser.activeCompanyId) {
            console.log("[Google SignIn] Step 4: User has companies but no activeCompanyId, setting default...");
            await prisma.user.update({
              where: { id: dbUser.id },
              data: { activeCompanyId: dbUser.companies[0].companyId }
            });
          }

          console.log("[Google SignIn] COMPLETED successfully");
          return true;
        } catch (error) {
          console.error("[Google SignIn] FATAL ERROR in callback:", error);
          // Return false to trigger "Access Denied" if we can't handle the user login
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        console.log("JWT Callback (Initial Sign In):", { id: user.id, email: user.email, role: (user as any).role });
        // This runs only on sign in
        token.sub = user.id;
        token.role = (user as any).role || "ADMIN";
        token.activeCompanyId = (user as any).activeCompanyId;
        token.companyName = (user as any).companyName;
        token.companyLimit = (user as any).companyLimit;
        token.permissions = (user as any).permissions;
      }
      
      // If we don't have company info or role in token (e.g. session was already active)
      // or if it's a Google sign in that didn't go through the custom authorize
      if ((!token.activeCompanyId || !token.permissions || !token.role) && token.email) {
        console.log("JWT Callback: Fetching user data from DB for:", token.email);
        try {
          const dbUser = await prisma.user.findUnique({
            where: { email: token.email },
            include: {
              companies: {
                include: { company: true }
              },
              subscription: true
            }
          });

          if (dbUser) {
            const activeCompanyId = dbUser.activeCompanyId || dbUser.companies[0]?.companyId;
            const activeCompanyRelation = dbUser.companies.find(c => c.companyId === activeCompanyId);
            const hasGlobalAccess = dbUser.role === "SUPER_ADMIN" || dbUser.companies.some(c => c.canManageCompany);

            token.sub = dbUser.id;
            token.role = dbUser.role;
            token.activeCompanyId = activeCompanyId || null;
            token.companyName = activeCompanyRelation?.company?.name || null;
            token.companyLimit = dbUser.subscription?.companyLimit || 100;
            token.permissions = {
              role: hasGlobalAccess ? "ADMIN" : (activeCompanyRelation?.role || "VIEWER"),
              canAdd: hasGlobalAccess || (activeCompanyRelation?.canAdd ?? false),
              canEdit: hasGlobalAccess || (activeCompanyRelation?.canEdit ?? false),
              canDelete: hasGlobalAccess || (activeCompanyRelation?.canDelete ?? false),
              canManageCompany: hasGlobalAccess || (activeCompanyRelation?.canManageCompany ?? false),
              menuAccess: activeCompanyRelation?.menuAccess as string[] | null,
            };
            console.log("JWT Callback: Updated token with DB data", { role: token.role });
          }
        } catch (error) {
          console.error("Error in JWT callback fetching user:", error);
        }
      }
      
      // Handle manual session updates (like company switching)
      if (trigger === "update" && session) {
        // If update() was called with a user object, merge its properties
        if (session.user) {
          return { ...token, ...session.user };
        }
        // Otherwise merge the session object directly
        return { ...token, ...session };
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role || "ADMIN";
        session.user.activeCompanyId = token.activeCompanyId;
        session.user.companyName = token.companyName;
        session.user.companyLimit = token.companyLimit;
        session.user.permissions = token.permissions;
      }
      return session;
    },
  },
  events: {
    async signOut({ token }) {
      try {
        if (token?.email) {
          const user = await prisma.user.findUnique({
            where: { email: token.email },
          });
          if (user) {
            await prisma.auditLog.create({
              data: {
                userId: user.id,
                module: "USER",
                action: "LOGOUT",
                description: "Kullanıcı çıkış yaptı.",
              },
            });
          }
        }
      } catch (error) {
        console.error("SignOut event error:", error);
      }
    },
  },
};
