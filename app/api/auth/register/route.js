import { createAccount, ensureStoreReady, flushStoreWrites } from "@/app/lib/store";

export async function POST(request) {
    try {
        await ensureStoreReady();
        const body = await request.json();
        const result = createAccount({
            username: body?.username,
            displayName: body?.displayName,
            password: body?.password,
        });
        if (!result.ok) {
            return Response.json({ error: result.error }, { status: 400 });
        }
        await flushStoreWrites();
        return Response.json({ user: result.user }, { status: 201 });
    } catch {
        return Response.json({ error: "An error occurred" }, { status: 500 });
    }
}
