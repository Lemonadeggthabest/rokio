export const authConfig = {
    pages: {
        signIn: "/login",
    },
    callbacks: {
        authorized({ auth, request: { nextUrl } }) {
            const isLoggedIn = Boolean(auth?.user);
            const { pathname } = nextUrl;
            const isAuthPage = pathname === "/login" || pathname === "/signup";

            if (isAuthPage) {
                if (isLoggedIn) {
                    return Response.redirect(new URL("/home", nextUrl));
                }
                return true;
            }

            // Everything else requires an account: visitors land on the login page first.
            return isLoggedIn;
        },
    },
    providers: [],
};
