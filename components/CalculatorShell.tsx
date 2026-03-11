"use client";

import { useEffect, useMemo, useState } from "react";
import BrandLogo from "./BrandLogo";
import styles from "./CalculatorShell.module.css";
import {
  displayBand,
  type BusinessAge,
  type CalculationResult,
  type CalculatorInput,
} from "../lib/calculator";

interface CalculatorShellProps {
  initialInput: CalculatorInput;
  initialResult: CalculationResult;
}

function formatCurrency(value: number, digits = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function formatNumber(value: number, digits = 2) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA",
  "HI","ID","IL","IN","IA","KS","KY","LA","ME","MD",
  "MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC",
  "SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","DC"
];

export default function CalculatorShell({
  initialInput,
  initialResult,
}: CalculatorShellProps) {
  const defaultTown =
    process.env.NEXT_PUBLIC_DEFAULT_TOWN || "Washington, D.C.";
  const defaultServiceArea =
    process.env.NEXT_PUBLIC_DEFAULT_SERVICE_AREA ||
    "Alexandria and surrounding communities";

  const [town, setTown] = useState(defaultTown);
  const [serviceArea] = useState(defaultServiceArea);
  const [form, setForm] = useState<CalculatorInput>(initialInput);
  const [result, setResult] = useState<CalculationResult>(initialResult);
  const [isLoading, setIsLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [submitState, setSubmitState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [submitMessage, setSubmitMessage] = useState("");

  const [lead, setLead] = useState({
    firstName: "",
    lastName: "",
    company: "",
    phone: "",
    email: "",
    notes: "",
  });

  useEffect(() => {
    const storedTown = window.localStorage.getItem("dac-town");
    const params = new URLSearchParams(window.location.search);
    const townParam = params.get("town");

    if (townParam?.trim()) {
      setTown(townParam.trim());
    } else if (storedTown?.trim()) {
      setTown(storedTown.trim());
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("dac-town", town);
  }, [town]);

  useEffect(() => {
    const controller = new AbortController();

    const run = async () => {
      try {
        setIsLoading(true);

        const response = await fetch("/api/calculate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Calculation request failed.");
        }

        const data = (await response.json()) as CalculationResult;
        setResult(data);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error(error);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    run();
    return () => controller.abort();
  }, [form]);

  const geoHeadline = useMemo(
    () => `Based in ${town || defaultTown} | Serving ${serviceArea}`,
    [town, defaultTown, serviceArea]
  );

  const setBusinessAge = (businessAge: BusinessAge) =>
    setForm((prev) => ({ ...prev, businessAge }));

  const laneAccentTitle =
    result.lane.product === "corerate"
      ? "CoreRate pricing lane"
      : result.lane.product === "flexrate"
      ? "FlexRate funding lane"
      : result.lane.product === "giggle"
      ? "Giggle instant lane"
      : "Manual review lane";

  const productionSummary = `${formatCurrency(result.desiredMonthlyIncome)} income target → ${formatCurrency(result.tpbrNeeded)} TPBR → ${formatNumber(result.requiredClients, 2)} clients → ${formatNumber(result.requiredOwnerConversations, 0)} owner conversations`;

  async function handleLeadSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitState("loading");
    setSubmitMessage("");

    try {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...lead,
          town,
          serviceArea,
          stateCode: form.stateCode,
          desiredMonthlyIncome: result.desiredMonthlyIncome,
          lowestMonthlyRevenue: result.lowestMonthlyRevenue,
          commissionTier: result.commissionTier,
          businessAge: form.businessAge,
          accountType: form.accountType,
          ficoScore: form.ficoScore,
          nsfProfile: form.nsfProfile,
          laneBadge: result.lane.badge,
          approvalBand: displayBand(result.approvalBand),
          repaymentBand: result.repaymentBand.label,
          productionSummary,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || "Lead submission failed.");
      }

      setSubmitState("success");
      setSubmitMessage("Review request sent to Notion.");
      setLead({
        firstName: "",
        lastName: "",
        company: "",
        phone: "",
        email: "",
        notes: "",
      });
    } catch (error) {
      setSubmitState("error");
      setSubmitMessage(
        error instanceof Error ? error.message : "Lead submission failed."
      );
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.headerInner}>
            <div className={styles.brandRow}>
              <BrandLogo variant="dac" />
              <div className={styles.brandText}>
                David Allen Capital, Inc. Independent Broker
              </div>
            </div>

            <div className={styles.headerActions}>
              <a href="#calculator" className={styles.secondaryButton}>
                See the math
              </a>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => setDrawerOpen(true)}
              >
                Book a funding review
              </button>
            </div>
          </div>
        </div>
      </header>

      <section className={styles.heroSection}>
        <div className={styles.container}>
          <div className={styles.heroGrid}>
            <div className={styles.heroMain}>
              <div className={styles.geoBar}>
                <span>{geoHeadline}</span>
                <input
                  className={styles.townInput}
                  value={town}
                  onChange={(e) => setTown(e.target.value)}
                  aria-label="Town"
                />
              </div>

              <div className={styles.eyebrow}>Trust before transactions</div>
              <h1 className={styles.heroTitle}>
                Funding clarity for business owners in Washington, D.C., Alexandria, and nearby communities.
              </h1>
              <p className={styles.heroBody}>
                Start with your monthly income target. Back into the bonus revenue.
                See the number of fundings and owner conversations it takes to hit
                the month without pretending the funnel builds itself.
              </p>

              <div className={styles.trustBlock}>
                If a bank has ever said no or left you confused about your funding
                options, you&apos;re not alone. We help when the bank can&apos;t.
              </div>

              <div className={styles.heroActions}>
                <a href="#calculator" className={styles.primaryButton}>
                  Run my numbers
                </a>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setDrawerOpen(true)}
                >
                  Request a review
                </button>
              </div>

              <div className={styles.operatorStrip}>
                <div className={styles.operatorCard}>
                  <div className={styles.operatorLabel}>Planning baseline</div>
                  <div className={styles.operatorValue}>40 conversations = 1 app</div>
                </div>
                <div className={styles.operatorCard}>
                  <div className={styles.operatorLabel}>Anchor market</div>
                  <div className={styles.operatorValue}>{town || defaultTown} + nearby communities</div>
                </div>
              </div>
            </div>

            <aside className={styles.heroAside}>
              <div className={styles.heroImageWrap}>
                <img
                  src="/dac-agents-header.png"
                  alt="DAC brand banner"
                  className={styles.heroImage}
                />
              </div>

              <div className={styles.heroAsideBody}>
                <div className={styles.logoCluster}>
                  <BrandLogo variant="dac" small />
                  <BrandLogo variant="bb-dark" small />
                </div>

                <div className={styles.laneBadge}>{result.lane.badge}</div>
                <h2 className={styles.asideTitle}>{result.lane.heading}</h2>
                <p className={styles.asideCopy}>{result.lane.subheading}</p>

                <div className={styles.summaryStack}>
                  <div className={styles.summaryCard}>
                    <div className={styles.summaryLabel}>
                      Target personal bonus revenue
                    </div>
                    <div className={styles.summaryValue}>
                      {formatCurrency(result.tpbrNeeded)}
                    </div>
                    <div className={styles.summaryNote}>
                      Desired income ÷ commission tier
                    </div>
                  </div>

                  <div className={styles.summaryCard}>
                    <div className={styles.summaryLabel}>Required funded clients</div>
                    <div className={styles.summaryValue}>
                      {formatNumber(result.requiredClients, 2)}
                    </div>
                    <div className={styles.summaryNote}>
                      TPBR ÷ $4,000 average bonus revenue
                    </div>
                  </div>

                  <div className={styles.summaryCard}>
                    <div className={styles.summaryLabel}>
                      Total owner conversations
                    </div>
                    <div className={styles.summaryValue}>
                      {formatNumber(result.requiredOwnerConversations, 0)}
                    </div>
                    <div className={styles.summaryNote}>
                      Required clients × 80 conversations
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className={styles.proofSection}>
        <div className={styles.container}>
          <div className={styles.proofCard}>
            <div className={styles.proofImageWrap}>
              <img
                src="/partnered-together.png"
                alt="DAC and BankBreezy partnership graphic"
                className={styles.proofImage}
              />
            </div>
            <div className={styles.proofContent}>
              <div className={styles.eyebrow}>Trust signal</div>
              <h2 className={styles.sectionTitle}>
                One application. Best offer. Cleaner owner conversations.
              </h2>
              <p className={styles.sectionText}>
                The goal is not to overwhelm a business owner with product jargon.
                The goal is to quickly identify fit, explain realistic repayment,
                and move the right file into the right lane.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="calculator" className={styles.section}>
        <div className={styles.container}>
          <div className={styles.calculatorGrid}>
            <div className={styles.panel}>
              <div className={styles.eyebrow}>Interactive inputs</div>
              <h2 className={styles.sectionTitle}>Dial in the target</h2>
              <p className={styles.sectionText}>
                Drag the sliders. Switch the business profile. The math engine
                recalculates in real time and routes the file into the right lane.
              </p>

              <div className={styles.controlGroup}>
                <div className={styles.controlTop}>
                  <div className={styles.controlLabel}>Desired Monthly Income</div>
                  <div className={styles.controlValue}>
                    {formatCurrency(form.desiredMonthlyIncome)}
                  </div>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={50000}
                  step={250}
                  value={form.desiredMonthlyIncome}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      desiredMonthlyIncome: Number(e.target.value),
                    }))
                  }
                />
                <div className={styles.controlHint}>
                  Start with the month you want to produce.
                </div>
              </div>

              <div className={styles.controlGroup}>
                <div className={styles.controlTop}>
                  <div className={styles.controlLabel}>
                    Lowest monthly revenue in last 90 days
                  </div>
                  <div className={styles.controlValue}>
                    {formatCurrency(form.lowestMonthlyRevenue)}
                  </div>
                </div>
                <input
                  type="range"
                  min={1000}
                  max={200000}
                  step={500}
                  value={form.lowestMonthlyRevenue}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      lowestMonthlyRevenue: Number(e.target.value),
                    }))
                  }
                />
                <div className={styles.controlHint}>
                  Revenue and account type both affect routing now.
                </div>
              </div>

              <div className={styles.controlGroup}>
                <div className={styles.controlLabel}>Bank account type</div>
                <div className={styles.segmented}>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, accountType: "personal" }))
                    }
                    className={
                      form.accountType === "personal"
                        ? styles.segmentActive
                        : styles.segment
                    }
                  >
                    Personal
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, accountType: "business" }))
                    }
                    className={
                      form.accountType === "business"
                        ? styles.segmentActive
                        : styles.segment
                    }
                  >
                    Business
                  </button>
                </div>
              </div>

              <div className={styles.controlGroup}>
                <div className={styles.controlLabel}>Time in business</div>
                <div className={styles.segmented}>
                  {(["<6m", "6-24m", "2+"] as BusinessAge[]).map((age) => (
                    <button
                      key={age}
                      type="button"
                      onClick={() => setBusinessAge(age)}
                      className={
                        form.businessAge === age
                          ? styles.segmentActive
                          : styles.segment
                      }
                    >
                      {age === "<6m"
                        ? "< 6 months"
                        : age === "6-24m"
                        ? "6 - 24 months"
                        : "2+ years"}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.controlGroup}>
                <div className={styles.controlTop}>
                  <div className={styles.controlLabel}>Approximate FICO</div>
                  <div className={styles.controlValue}>{form.ficoScore}</div>
                </div>
                <input
                  type="range"
                  min={500}
                  max={850}
                  step={10}
                  value={form.ficoScore}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      ficoScore: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <div className={styles.controlGroup}>
                <div className={styles.controlLabel}>
                  NSF / negative days in last 3 months
                </div>
                <div className={styles.segmented}>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, nsfProfile: "0-5" }))
                    }
                    className={
                      form.nsfProfile === "0-5"
                        ? styles.segmentActive
                        : styles.segment
                    }
                  >
                    0 - 5
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, nsfProfile: "6+" }))
                    }
                    className={
                      form.nsfProfile === "6+"
                        ? styles.segmentActive
                        : styles.segment
                    }
                  >
                    6+
                  </button>
                </div>
              </div>

              <div className={styles.controlGroup}>
                <div className={styles.controlLabel}>State</div>
                <select
                  className={styles.selectInput}
                  value={form.stateCode}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      stateCode: e.target.value,
                    }))
                  }
                >
                  {US_STATES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.controlGroup}>
                <div className={styles.controlTop}>
                  <div className={styles.controlLabel}>Commission Tier</div>
                  <div className={styles.controlValue}>
                    {formatNumber(form.commissionTier, 1)}%
                  </div>
                </div>
                <input
                  type="range"
                  min={10}
                  max={80}
                  step={2.5}
                  value={form.commissionTier}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      commissionTier: Number(e.target.value),
                    }))
                  }
                />
              </div>
            </div>

            <div id="funding-lane" className={styles.panelBlue}>
              <div className={styles.eyebrowLight}>Dynamic funding lane</div>
              <h2 className={styles.sectionTitleLight}>{result.lane.badge}</h2>
              <p className={styles.sectionTextLight}>{result.lane.summary}</p>

              <div className={styles.metricsGrid}>
                {result.lane.metrics.map((metric) => (
                  <div key={metric.label} className={styles.metricTileDark}>
                    <div className={styles.metricTileLabel}>{metric.label}</div>
                    <div className={styles.metricTileValue}>{metric.value}</div>
                  </div>
                ))}
              </div>

              {result.lane.restrictions?.length ? (
                <div className={styles.warningBox}>
                  {result.lane.restrictions.map((item) => (
                    <div key={item}>{item}</div>
                  ))}
                </div>
              ) : null}

              <div className={styles.statusRow}>
                <span className={styles.loadingDot} />
                <span>
                  {isLoading
                    ? "Recalculating production plan..."
                    : `Live math engine active | ${laneAccentTitle}`}
                </span>
              </div>

              <div className={styles.sidebarCtaStack}>
                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={() => setDrawerOpen(true)}
                >
                  Book a funding review
                </button>
                <div className={styles.sidebarMiniBrand}>
                  <BrandLogo variant="bb-light" small />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.container}>
          <div className={styles.eyebrow}>Hidden backend math engine</div>
          <h2 className={styles.sectionTitle}>Your monthly production picture</h2>
          <p className={styles.sectionText}>
            No fluff. These are the four numbers that matter.
          </p>

          <div className={styles.resultsGrid}>
            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>Desired Monthly Income</div>
              <div className={styles.metricValue}>
                {formatCurrency(result.desiredMonthlyIncome)}
              </div>
              <div className={styles.metricNote}>
                The personal target you want the month to produce.
              </div>
            </div>

            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>TPBR Needed</div>
              <div className={styles.metricValue}>
                {formatCurrency(result.tpbrNeeded)}
              </div>
              <div className={styles.metricNote}>
                Income ÷ commission tier
              </div>
            </div>

            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>Required Clients</div>
              <div className={styles.metricValue}>
                {formatNumber(result.requiredClients, 2)}
              </div>
              <div className={styles.metricNote}>
                Operational target: {result.roundedClients} clients
              </div>
            </div>

            <div className={styles.metricCard}>
              <div className={styles.metricLabel}>Owner Conversations</div>
              <div className={styles.metricValue}>
                {formatNumber(result.requiredOwnerConversations, 0)}
              </div>
              <div className={styles.metricNote}>
                Operational target: {result.roundedOwnerConversations} conversations
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="cost-benefit" className={styles.section}>
        <div className={styles.container}>
          <div className={styles.visualGrid}>
            <div className={styles.panel}>
              <div className={styles.eyebrow}>Cost-benefit visualizer</div>
              <h2 className={styles.sectionTitle}>Repayment expectations</h2>
              <p className={styles.sectionText}>
                Show the likely funding band, then the likely repayment band.
                Clean math builds trust before the call ever starts.
              </p>

              <div className={styles.costGrid}>
                <div className={styles.costCardAccent}>
                  <div className={styles.metricLabel}>Approval band</div>
                  <div className={styles.costBig}>
                    {displayBand(result.approvalBand)}
                  </div>
                  <div className={styles.metricNote}>
                    {result.approvalBand.label}
                  </div>
                </div>

                <div className={styles.costCard}>
                  <div className={styles.metricLabel}>Illustrative repayment</div>
                  <div className={styles.costBig}>
                    {displayBand(result.repaymentExample)}
                  </div>
                  <div className={styles.metricNote}>
                    {result.repaymentBand.label}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className={styles.primaryButtonLarge}
                onClick={() => setDrawerOpen(true)}
              >
                Do The Benefits Outweigh The Costs?
              </button>
            </div>

            <div className={styles.panel}>
              <div className={styles.costGrid}>
                <div
                  className={
                    result.lane.product === "corerate"
                      ? styles.costCardAccent
                      : styles.costCard
                  }
                >
                  <div className={styles.metricLabel}>CoreRate</div>
                  <div className={styles.costBand}>1.15x - 1.25x</div>
                  <div className={styles.metricNote}>
                    Best pricing lane for stronger files with 2+ years in business.
                  </div>
                </div>

                <div
                  className={
                    result.lane.product === "flexrate"
                      ? styles.costCardAccent
                      : styles.costCard
                  }
                >
                  <div className={styles.metricLabel}>FlexRate</div>
                  <div className={styles.costBand}>1.26x - 1.50x</div>
                  <div className={styles.metricNote}>
                    Wider band for workable but less-prime files.
                  </div>
                </div>

                <div
                  className={
                    result.lane.product === "giggle"
                      ? styles.costCardAccent
                      : styles.costCard
                  }
                >
                  <div className={styles.metricLabel}>Giggle</div>
                  <div className={styles.costBand}>1.29x - 1.69x</div>
                  <div className={styles.metricNote}>
                    Smaller-dollar instant lane with weekly payment structure.
                  </div>
                </div>

                <div
                  className={
                    result.lane.product === "manual-review"
                      ? styles.costCardAccent
                      : styles.costCard
                  }
                >
                  <div className={styles.metricLabel}>Manual Review</div>
                  <div className={styles.costBand}>Needs review</div>
                  <div className={styles.metricNote}>
                    Bigger-funding threshold is met, but the file is not a clean published fit yet.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer id="disclaimer" className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerCard}>
            <div className={styles.footerCopy}>
              <p>
                All examples and scenarios shown are for illustration and
                mathematical demonstration purposes only. Earnings depend on
                personal effort, skill, and market conditions. No income is earned
                without acquiring customers.
              </p>
              <div className={styles.footerBrand}>
                David Allen Capital, Inc. Independent Broker
              </div>
            </div>
            <BrandLogo variant="dac" small />
          </div>
        </div>
      </footer>

      <div
        className={`${styles.drawerBackdrop} ${drawerOpen ? styles.drawerBackdropOpen : ""}`}
        onClick={() => setDrawerOpen(false)}
      />
      <aside className={`${styles.drawer} ${drawerOpen ? styles.drawerOpen : ""}`}>
        <div className={styles.drawerHeader}>
          <div>
            <div className={styles.eyebrow}>Funding review</div>
            <h3 className={styles.drawerTitle}>Request a local funding review</h3>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={() => setDrawerOpen(false)}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className={styles.drawerBrandRow}>
          <BrandLogo variant="dac" small />
          <BrandLogo variant="bb-dark" small />
        </div>

        <div className={styles.drawerSummary}>
          <div className={styles.drawerSummaryLabel}>Current plan snapshot</div>
          <div className={styles.drawerSummaryText}>{productionSummary}</div>
          <div className={styles.drawerSummarySub}>
            {geoHeadline} | {result.lane.badge} | {displayBand(result.approvalBand)}
          </div>
        </div>

        <form className={styles.leadForm} onSubmit={handleLeadSubmit}>
          <div className={styles.formGrid}>
            <input
              className={styles.formInput}
              placeholder="First name"
              required
              value={lead.firstName}
              onChange={(e) => setLead((prev) => ({ ...prev, firstName: e.target.value }))}
            />
            <input
              className={styles.formInput}
              placeholder="Last name"
              required
              value={lead.lastName}
              onChange={(e) => setLead((prev) => ({ ...prev, lastName: e.target.value }))}
            />
          </div>

          <input
            className={styles.formInput}
            placeholder="Company name"
            value={lead.company}
            onChange={(e) => setLead((prev) => ({ ...prev, company: e.target.value }))}
          />

          <div className={styles.formGrid}>
            <input
              className={styles.formInput}
              placeholder="Phone"
              required
              value={lead.phone}
              onChange={(e) => setLead((prev) => ({ ...prev, phone: e.target.value }))}
            />
            <input
              className={styles.formInput}
              placeholder="Email"
              type="email"
              required
              value={lead.email}
              onChange={(e) => setLead((prev) => ({ ...prev, email: e.target.value }))}
            />
          </div>

          <textarea
            className={styles.formTextarea}
            placeholder="What would you fix right now if cash was not the issue?"
            value={lead.notes}
            onChange={(e) => setLead((prev) => ({ ...prev, notes: e.target.value }))}
          />

          <button
            type="submit"
            className={styles.primaryButtonLarge}
            disabled={submitState === "loading"}
          >
            {submitState === "loading" ? "Sending..." : "Send review request"}
          </button>

          {submitMessage ? (
            <div className={styles.drawerFinePrint}>{submitMessage}</div>
          ) : null}
        </form>
      </aside>

      <div className={styles.mobileStickyBar}>
        <button
          type="button"
          className={styles.mobileStickyButton}
          onClick={() => setDrawerOpen(true)}
        >
          Book a funding review
        </button>
      </div>
    </main>
  );
}