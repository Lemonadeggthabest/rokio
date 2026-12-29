"use server";

import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { auth, signIn, signOut } from "@/auth";
import { readImageInfo } from "@/app/lib/imageInfo";
import { ITEM_KINDS } from "@/app/lib/items";
import { deleteUploadFile, saveUploadFile } from "@/app/lib/files";
import {
    addCommunityRank,
    adminBan,
    adminDeleteUser,
    adminKick,
    adminSetBadge,
    adminSetRokis,
    buyItem,
    changeAccountPassword,
    claimDailyRobux,
    claimOgReward,
    createAccessoryItem,
    createAccount,
    createClothingItem,
    createCommunity,
    deleteCommunity,
    deleteCommunityRank,
    deleteItem,
    ensureStoreReady,
    flushStoreWrites,
    getDailyRobuxStatus,
    joinCommunity,
    leaveCommunity,
    listCommunities,
    listInbox,
    listItems,
    markMessageRead,
    removeCommunityMember,
    resetAvatarOutfit,
    respondJoinRequest,
    saveAvatarHeadshot,
    saveAvatarOutfit,
    saveItemThumb,
    sendMessage,
    setCommunityMemberRank,
    updateAccountProfile,
    updateAccountProfileBio,
    updateCommunity,
    updateItem,
} from "@/app/lib/store";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

function isRedirectError(error) {
    return typeof error?.digest === "string" && error.digest.startsWith("NEXT_REDIRECT");
}

function safeRedirectPath(value, fallback = "/home") {
    const target = typeof value === "string" ? value : "";
    if (target.startsWith("/") && !target.startsWith("//")) return target;
    return fallback;
}

async function currentUser() {
    const session = await auth();
    return session?.userData ?? null;
}

async function revalidateSite() {
    await flushStoreWrites();
    revalidatePath("/home");
    revalidatePath("/users", "layout");
    revalidatePath("/catalog");
    revalidatePath("/catalog/[id]", "page");
    revalidatePath("/communities");
    revalidatePath("/communities/[id]", "page");
    revalidatePath("/create");
    revalidatePath("/admin");
    revalidatePath("/staff");
    revalidatePath("/my/groups");
    revalidatePath("/my/account");
    revalidatePath("/my/messages");
    revalidatePath("/my/transactions");
    revalidatePath("/upgrades/robux");
}

// ---- auth -----------------------------------------------------------------

export async function authenticate(prevState, formData) {
    const username = String(formData.get("username") || "").trim();
    const password = String(formData.get("password") || "");
    if (!username || !password) {
        return "Enter your username and password";
    }
    try {
        await signIn("credentials", {
            username: formData.get("username"),
            password: formData.get("password"),
            redirectTo: safeRedirectPath(formData.get("redirectTo")),
        });
    } catch (error) {
        if (isRedirectError(error)) throw error;
        const type = error?.type || error?.cause?.err?.type || error?.cause?.type;
        if (type === "CredentialsSignin") {
            return "Invalid username or password";
        }
        if (error instanceof AuthError) {
            return "An error occurred";
        }
        throw error;
    }
}

export async function registerAccount(prevState, formData) {
    const username = String(formData.get("username") || "").trim();
    const displayName = String(formData.get("displayName") || "").trim();
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");

    if (password !== confirmPassword) {
        return "Passwords do not match";
    }

    await ensureStoreReady();
    const result = createAccount({ username, displayName, password });
    if (!result.ok) {
        return result.error;
    }
    await flushStoreWrites();

    try {
        await signIn("credentials", {
            username: result.user.username,
            password,
            redirectTo: safeRedirectPath(formData.get("redirectTo")),
        });
    } catch (error) {
        if (isRedirectError(error)) throw error;
        return "Your account was created, but logging in automatically failed. Please log in.";
    }
}

// Server-side logout: clears the session cookie and always sends the player
// back to the login page, so the account (including @Owner) always requires
// the username and password again.
export async function logoutAction() {
    await signOut({ redirectTo: "/login" });
}

// ---- existing account features -------------------------------------------

export async function claimDailyRobuxAction() {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = claimDailyRobux(user.id);
    if (!result.ok) {
        return { ok: false, error: result.error, status: result.status ?? getDailyRobuxStatus(user.id) };
    }
    await flushStoreWrites();
    revalidatePath("/upgrades/robux");
    revalidatePath("/my/transactions");
    revalidatePath("/home");
    return { ok: true, claimed: result.claimed, status: result.status };
}

export async function sendMessageAction({ to, subject, body }) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = sendMessage({ fromUserId: user.id, toUsername: to, subject, body });
    if (!result.ok) return result;

    await flushStoreWrites();
    revalidatePath("/my/messages");
    return { ok: true, to: result.to, inbox: listInbox(user.id) };
}

export async function readMessageAction(messageId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = markMessageRead(user.id, messageId);
    if (!result.ok) return result;
    await flushStoreWrites();
    revalidatePath("/my/messages");
    revalidatePath("/home");
    return { ok: true, inbox: result.inbox };
}

export async function claimOgRewardAction(messageId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = claimOgReward(user.id, messageId);
    if (!result.ok) return result;
    await flushStoreWrites();
    revalidatePath("/my/messages");
    revalidatePath("/home");
    revalidatePath("/my/transactions");
    return result;
}

export async function saveAvatarAction(outfitJson, headshot = undefined) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = saveAvatarOutfit(user.id, outfitJson, headshot);
    if (result.ok) {
        await flushStoreWrites();
        revalidatePath("/my/avatar");
        revalidatePath(`/users/${user.id}/profile`);
        revalidatePath("/", "layout");
    }
    return result;
}

export async function saveAvatarHeadshotAction(headshot) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = saveAvatarHeadshot(user.id, headshot);
    if (result.ok) {
        await flushStoreWrites();
        revalidatePath("/my/avatar");
        revalidatePath(`/users/${user.id}/profile`);
        revalidatePath("/", "layout");
    }
    return result;
}

export async function resetAvatarAction() {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = resetAvatarOutfit(user.id);
    if (result.ok) {
        await flushStoreWrites();
        revalidatePath("/my/avatar");
        revalidatePath(`/users/${user.id}/profile`);
        revalidatePath("/", "layout");
    }
    return result;
}

export async function updateProfileAction(prevState, formData) {
    const user = await currentUser();
    if (!user) return { ok: false, message: "You need to be logged in." };

    const result = updateAccountProfile(user.id, {
        displayName: formData.get("displayName"),
        bio: formData.get("bio"),
    });
    if (!result.ok) return { ok: false, message: result.error };

    await flushStoreWrites();
    revalidatePath("/my/account");
    revalidatePath(`/users/${user.id}/profile`);
    return { ok: true, message: "Your profile has been updated." };
}

export async function updateProfileBioAction(bio) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = updateAccountProfileBio(user.id, bio);
    if (!result.ok) return { ok: false, error: result.error };
    await flushStoreWrites();
    revalidatePath(`/users/${user.id}/profile`);
    revalidatePath("/my/account");
    return { ok: true, bio: result.bio };
}

export async function changePasswordAction(prevState, formData) {
    const user = await currentUser();
    if (!user) return { ok: false, message: "You need to be logged in." };

    const newPassword = String(formData.get("newPassword") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    if (newPassword !== confirmPassword) {
        return { ok: false, message: "New passwords do not match." };
    }

    const result = changeAccountPassword(user.id, {
        currentPassword: formData.get("currentPassword"),
        newPassword,
    });
    if (!result.ok) return { ok: false, message: result.error };

    await flushStoreWrites();
    return { ok: true, message: "Your password has been updated." };
}

// ---- communities ----------------------------------------------------------

export async function createCommunityAction({ name, description, joinMode }) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = createCommunity(user.id, { name, description, joinMode });
    if (result.ok) await revalidateSite();
    return result;
}

export async function updateCommunityAction(communityId, data) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = updateCommunity(user.id, communityId, data);
    if (result.ok) await revalidateSite();
    return result;
}

export async function deleteCommunityAction(communityId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = deleteCommunity(user.id, communityId);
    if (result.ok) await revalidateSite();
    return result;
}

export async function joinCommunityAction(communityId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = joinCommunity(user.id, communityId);
    if (result.ok) await revalidateSite();
    return result;
}

export async function leaveCommunityAction(communityId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = leaveCommunity(user.id, communityId);
    if (result.ok) await revalidateSite();
    return result;
}

export async function respondJoinRequestAction(communityId, targetUserId, accept) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = respondJoinRequest(user.id, communityId, targetUserId, accept);
    if (result.ok) await revalidateSite();
    return result;
}

export async function addCommunityRankAction(communityId, name) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = addCommunityRank(user.id, communityId, name);
    if (result.ok) await revalidateSite();
    return result;
}

export async function deleteCommunityRankAction(communityId, rankId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = deleteCommunityRank(user.id, communityId, rankId);
    if (result.ok) await revalidateSite();
    return result;
}

export async function setCommunityMemberRankAction(communityId, targetUserId, rankId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = setCommunityMemberRank(user.id, communityId, targetUserId, rankId);
    if (result.ok) await revalidateSite();
    return result;
}

export async function removeCommunityMemberAction(communityId, targetUserId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = removeCommunityMember(user.id, communityId, targetUserId);
    if (result.ok) await revalidateSite();
    return result;
}

// ---- marketplace items ----------------------------------------------------

export async function createClothingItemAction(formData) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const kind = String(formData.get("kind") || "");
    const spec = ITEM_KINDS[kind];
    if (!spec || kind === "accessory") return { ok: false, error: "Choose T-Shirt, Shirt or Pants." };

    const file = formData.get("file");
    if (!file || typeof file === "string" || file.size === 0) {
        return { ok: false, error: "Choose an image file to upload." };
    }
    if (file.size > MAX_UPLOAD_BYTES) {
        return { ok: false, error: "That image is too large. Use an image under 8 MB." };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const info = readImageInfo(buffer);
    if (!info) return { ok: false, error: "Upload a PNG or JPG image." };
    if (info.width !== spec.width || info.height !== spec.height) {
        return {
            ok: false,
            error: `The ${spec.label} image must be exactly ${spec.width} × ${spec.height} pixels (your image is ${info.width} × ${info.height}).`,
        };
    }

    const filename = `item-${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${info.ext}`;
    await saveUploadFile(filename, buffer);

    const result = createClothingItem({
        creatorId: user.id,
        kind,
        name: formData.get("name"),
        price: formData.get("price"),
        file: filename,
        originalName: file.name,
    });
    if (!result.ok) {
        await deleteUploadFile(filename).catch(() => {});
        return result;
    }
    await revalidateSite();
    return result;
}

export async function createAccessoryItemAction(formData) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const file = formData.get("file");
    if (!file || typeof file === "string" || file.size === 0) {
        return { ok: false, error: "Choose a .rbxm or .rbxmx accessory file." };
    }
    if (file.size > MAX_UPLOAD_BYTES * 4) {
        return { ok: false, error: "That file is too large. Use a file under 32 MB." };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const isBinary = buffer.subarray(0, 8).toString("latin1") === "<roblox!";
    const head = buffer.subarray(0, 64).toString("utf8").replace(/^\uFEFF/, "").trimStart();
    const isXml = !isBinary && head.startsWith("<roblox");
    if (!isBinary && !isXml) {
        return { ok: false, error: "That is not a Roblox model file. Upload a .rbxm or .rbxmx accessory file." };
    }

    const ext = isXml ? "rbxmx" : "rbxm";
    const filename = `acc-${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    await saveUploadFile(filename, buffer);

    const result = createAccessoryItem({
        creatorId: user.id,
        name: formData.get("name"),
        price: formData.get("price"),
        assetType: String(formData.get("assetType") || ""),
        file: filename,
        originalName: file.name,
    });
    if (!result.ok) {
        await deleteUploadFile(filename).catch(() => {});
        return result;
    }
    await revalidateSite();
    return result;
}

export async function saveItemThumbAction(itemId, thumbData) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = saveItemThumb(user.id, itemId, thumbData);
    if (result.ok) await revalidateSite();
    return result;
}

export async function updateItemAction(itemId, { name, price }) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = updateItem(user.id, itemId, { name, price });
    if (result.ok) await revalidateSite();
    return result;
}

export async function deleteItemAction(itemId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = deleteItem(user.id, itemId);
    if (result.ok) {
        if (result.file) {
            await deleteUploadFile(result.file).catch(() => {});
        }
        await revalidateSite();
    }
    return result;
}

export async function buyItemAction(itemId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = buyItem(user.id, itemId);
    if (result.ok) await revalidateSite();
    return result;
}

// ---- admin / staff --------------------------------------------------------

export async function adminSetRokisAction(targetId, amount) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = adminSetRokis(user.id, targetId, amount);
    if (result.ok) await revalidateSite();
    return result;
}

export async function adminSetBadgeAction(targetId, badge, enabled) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = adminSetBadge(user.id, targetId, badge, enabled);
    if (result.ok) await revalidateSite();
    return result;
}

export async function adminBanAction(targetId, banned) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = adminBan(user.id, targetId, banned);
    if (result.ok) await revalidateSite();
    return result;
}

export async function adminKickAction(targetId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = adminKick(user.id, targetId);
    if (result.ok) await revalidateSite();
    return result;
}

export async function adminDeleteUserAction(targetId) {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };

    const result = adminDeleteUser(user.id, targetId);
    if (result.ok) await revalidateSite();
    return result;
}

// Used by the admin panel's "refresh lists" step.
export async function getAdminDataAction() {
    const user = await currentUser();
    if (!user) return { ok: false, error: "You need to be logged in." };
    return { ok: true, communities: listCommunities(), items: listItems() };
}
