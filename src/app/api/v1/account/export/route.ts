import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { consumeDistributedRateLimit } from "@/lib/distributed-rate-limit";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const rate = await consumeDistributedRateLimit("account-export:" + user.id, 2, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Please wait before creating another export." }, { status: 429 });

  const account = await db.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      updatedAt: true,
      memoryEnabled: true,
      projects: {
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, instructions: true, createdAt: true, updatedAt: true }
      },
      conversations: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true, title: true, projectId: true, createdAt: true, updatedAt: true,
          messages: {
            orderBy: { createdAt: "asc" },
            select: { id: true, role: true, content: true, model: true, createdAt: true, attachments: { select: { id: true, name: true, mimeType: true, sizeBytes: true, data: true, createdAt: true } } }
          }
        }
      },
      memories: {
        orderBy: { createdAt: "asc" },
        select: { id: true, content: true, createdAt: true, updatedAt: true }
      },
      githubConnection: {
        select: { login: true, scopes: true, selectedRepoFullName: true, selectedRepoDefaultBranch: true, createdAt: true, updatedAt: true }
      },
      personalAccessTokens: {
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, tokenPrefix: true, lastUsedAt: true, expiresAt: true, revokedAt: true, createdAt: true }
      },
      aiUsageEvents: {
        orderBy: { createdAt: "asc" },
        select: { id: true, providerId: true, model: true, inputTokens: true, outputTokens: true, totalTokens: true, latencyMs: true, estimatedCostUsd: true, fallbackFrom: true, toolsUsed: true, sourcesCount: true, createdAt: true }
      },
      aiBudgetReservations: {
        orderBy: { createdAt: "asc" },
        select: { id: true, providerId: true, model: true, reason: true, amountUsd: true, status: true, createdAt: true, settledAt: true }
      }
    }
  });

  if (!account) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  const exportedAccount = {
    ...account,
    conversations: account.conversations.map(conversation => ({
      ...conversation,
      messages: conversation.messages.map(message => ({
        ...message,
        attachments: message.attachments.map(attachment => ({
          id: attachment.id,
          name: attachment.name,
          mimeType: attachment.mimeType,
          sizeBytes: attachment.sizeBytes,
          dataBase64: Buffer.from(attachment.data).toString("base64"),
          createdAt: attachment.createdAt
        }))
      }))
    }))
  };

  return new NextResponse(JSON.stringify({
    product: "ZULU AI",
    exportedAt: new Date().toISOString(),
    account: exportedAccount
  }, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="zulu-ai-account-export.json"',
      "Cache-Control": "no-store, private"
    }
  });
}
