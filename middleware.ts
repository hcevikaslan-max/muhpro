export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/contacts/:path*",
    "/reconciliations/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/finance/:path*",
    "/purchasing/:path*",
    "/vehicles/:path*",
    "/personnel/:path*",
    "/calculations/:path*",
    "/vade-takip/:path*",
    "/tools/:path*",
    "/admin/:path*",
    "/sa/:path*",
  ],
};
