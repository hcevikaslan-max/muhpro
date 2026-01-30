import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      role: string;
      activeCompanyId?: string | null;
      companyName?: string | null;
      companyLimit?: number;
      permissions?: {
        role: string;
        canAdd: boolean;
        canEdit: boolean;
        canDelete: boolean;
        canManageCompany: boolean;
        menuAccess: string[] | null;
      };
    };
  }

  interface User {
    id: string;
    email: string;
    name?: string | null;
    role: string;
    activeCompanyId?: string | null;
    companyName?: string | null;
    companyLimit?: number;
    permissions?: {
      role: string;
      canAdd: boolean;
      canEdit: boolean;
      canDelete: boolean;
      canManageCompany: boolean;
      menuAccess: string[] | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    sub: string;
    role: string;
    activeCompanyId?: string | null;
    companyName?: string | null;
    companyLimit?: number;
    permissions?: {
      role: string;
      canAdd: boolean;
      canEdit: boolean;
      canDelete: boolean;
      canManageCompany: boolean;
      menuAccess: string[] | null;
    };
  }
}
