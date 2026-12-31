import { NextResponse } from "next/server";
import { createPublicClient, createWalletClient, http, keccak256, toBytes } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { callBuyGateway } from "@/lib/buyGateway";
import { CELO_RPC_URL, KRESTPAY_ESCROW_ABI, KRESTPAY_ESCROW_ADDRESS } from "@/lib/celo";

function extractViewsAndCaption(raw: unknown): { views: number; likes: number; caption: string } {
  const text = JSON.stringify(raw ?? {});
  // Pull highest plausible play/view count from live TikHub / YouTube response
  const viewMatches = [...text.matchAll(/"(?:play_count|playCount|view_count|viewCount|views)"\s*:\s*(\d+)/g)].map(
    (m) => Number(m[1])
  );
  const likeMatches = [...text.matchAll(/"(?:like_count|likeCount|digg_count|diggCount|likes)"\s*:\s*(\d+)/g)].map(
    (m) => Number(m[1])
  );
  const captionMatch = text.match(/"(?:caption|desc|title|text)"\s*:\s*"([^"]{1,300})"/);

  return {
    views: viewMatches.length ? Math.max(...viewMatches) : 0,
    likes: likeMatches.length ? Math.max(...likeMatches) : 0,
    caption: captionMatch?.[1] ?? "",
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      campaignId?: number;
      postUrl?: string;
      creatorAddress?: `0x${string}`;
      requiredTag?: string;
      minViews?: number;
    };

    const postUrl = (body.postUrl ?? "").trim();
    if (!postUrl || !/^https?:\/\//i.test(postUrl)) {
      return NextResponse.json(
        { error: "Paste a full public Instagram, TikTok, or YouTube URL." },
        { status: 400 }
      );
    }

    let raw: unknown;
    let platform = "unknown";

    if (/instagram\.com/i.test(postUrl)) {
      platform = "instagram";
      raw = await callBuyGateway(
        "https://gateway.usebuy.ai/v1/social/instagram/tools/tikhub-api-v1-instagram-v1-fetch-post-by-url",
        { queryParams: { post_url: postUrl } }
      );
    } else if (/tiktok\.com/i.test(postUrl)) {
      platform = "tiktok";
      const idMatch = postUrl.match(/\/video\/(\d+)/);
      if (!idMatch?.[1]) {
        return NextResponse.json(
          { error: "Paste a full TikTok video URL containing /video/<id>." },
          { status: 400 }
        );
      }
      raw = await callBuyGateway(
        "https://gateway.usebuy.ai/v1/social/tiktok/tools/tikhub-api-v1-tiktok-analytics-fetch-video-metrics",
        { queryParams: { item_id: idMatch[1] } }
      );
    } else if (/youtube\.com|youtu\.be/i.test(postUrl)) {
      platform = "youtube";
      raw = await callBuyGateway(
        "https://gateway.usebuy.ai/v1/social/youtube/videos/search",
        { query: postUrl }
      );
    } else {
      return NextResponse.json(
        { error: "Supported post URLs: Instagram, TikTok, or YouTube." },
        { status: 400 }
      );
    }

    const metrics = extractViewsAndCaption(raw);
    const minViews = body.minViews ?? 0;
    const requiredTag = (body.requiredTag ?? "").trim().toLowerCase();
    const rawStr = JSON.stringify(raw ?? "").toLowerCase();
    const tagMatched = !requiredTag || rawStr.includes(requiredTag.replace(/^#/, ""));
    const viewsMet = metrics.views >= minViews;

    let payoutTxHash: string | null = null;
    const verifierKey =
      process.env.VERIFIER_PRIVATE_KEY || process.env.DEPLOYER_PRIVATE_KEY;

    if (
      viewsMet &&
      tagMatched &&
      verifierKey &&
      KRESTPAY_ESCROW_ADDRESS &&
      body.campaignId &&
      body.creatorAddress
    ) {
      const account = privateKeyToAccount(
        (verifierKey.startsWith("0x") ? verifierKey : `0x${verifierKey}`) as `0x${string}`
      );
      const walletClient = createWalletClient({
        account,
        chain: celo,
        transport: http(CELO_RPC_URL),
      });
      const publicClient = createPublicClient({
        chain: celo,
        transport: http(CELO_RPC_URL),
      });

      const postHash = keccak256(toBytes(postUrl.toLowerCase()));
      payoutTxHash = await walletClient.writeContract({
        address: KRESTPAY_ESCROW_ADDRESS,
        abi: KRESTPAY_ESCROW_ABI,
        functionName: "releaseCreatorPayout",
        args: [
          BigInt(body.campaignId),
          body.creatorAddress,
          postHash,
          metrics.views,
        ],
      });
      await publicClient.waitForTransactionReceipt({
        hash: payoutTxHash as `0x${string}`,
      });
    }

    return NextResponse.json({
      platform,
      postUrl,
      verifiedViews: metrics.views,
      likes: metrics.likes,
      tagMatched,
      viewsMet,
      eligible: viewsMet && tagMatched,
      payoutTxHash,
      source: "usebuy.ai",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Live post verification failed." },
      { status: 502 }
    );
  }
}
