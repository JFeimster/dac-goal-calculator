import { NextRequest, NextResponse } from "next/server";
import { Client } from "@notionhq/client";

type LeadPayload = {
  firstName: string;
  lastName: string;
  company: string;
  phone: string;
  email: string;
  notes: string;
  town: string;
  serviceArea: string;
  stateCode: string;
  desiredMonthlyIncome: number;
  lowestMonthlyRevenue: number;
  commissionTier: number;
  businessAge: string;
  accountType: string;
  ficoScore: number;
  nsfProfile: string;
  laneBadge: string;
  approvalBand: string;
  repaymentBand: string;
  productionSummary: string;
};

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

function safeText(content: string) {
  return [{ type: "text" as const, text: { content: content || "" } }];
}

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as LeadPayload;

    if (!payload.firstName || !payload.lastName || !payload.phone || !payload.email) {
      return NextResponse.json(
        { error: "First name, last name, phone, and email are required." },
        { status: 400 }
      );
    }

    const notion = new Client({
      auth: requiredEnv("NOTION_TOKEN"),
    });

    const dataSourceId = requiredEnv("NOTION_DATA_SOURCE_ID");

    await notion.pages.create({
      parent: {
        type: "data_source_id",
        data_source_id: dataSourceId,
      },
      properties: {
        Name: {
          title: safeText(`${payload.firstName} ${payload.lastName}`.trim()),
        },
        Company: {
          rich_text: safeText(payload.company),
        },
        Email: {
          email: payload.email || null,
        },
        Phone: {
          phone_number: payload.phone || null,
        },
        Town: {
          rich_text: safeText(payload.town),
        },
        "Service Area": {
          rich_text: safeText(payload.serviceArea),
        },
        State: {
          rich_text: safeText(payload.stateCode),
        },
        "Funding Lane": {
          select: payload.laneBadge ? { name: payload.laneBadge } : null,
        },
        "Desired Income": {
          number: Number.isFinite(payload.desiredMonthlyIncome)
            ? payload.desiredMonthlyIncome
            : null,
        },
        Revenue: {
          number: Number.isFinite(payload.lowestMonthlyRevenue)
            ? payload.lowestMonthlyRevenue
            : null,
        },
        "Commission Tier": {
          number: Number.isFinite(payload.commissionTier)
            ? payload.commissionTier
            : null,
        },
        "Business Age": {
          select: payload.businessAge ? { name: payload.businessAge } : null,
        },
        "Account Type": {
          select: payload.accountType ? { name: payload.accountType } : null,
        },
        FICO: {
          number: Number.isFinite(payload.ficoScore) ? payload.ficoScore : null,
        },
        "NSF Profile": {
          select: payload.nsfProfile ? { name: payload.nsfProfile } : null,
        },
        "Approval Band": {
          rich_text: safeText(payload.approvalBand),
        },
        "Repayment Band": {
          rich_text: safeText(payload.repaymentBand),
        },
        "Production Summary": {
          rich_text: safeText(payload.productionSummary),
        },
        Notes: {
          rich_text: safeText(payload.notes),
        },
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lead submission failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}