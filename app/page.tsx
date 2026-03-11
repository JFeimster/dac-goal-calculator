import CalculatorShell from "../components/CalculatorShell";
import { runCalculator, type CalculatorInput } from "../lib/calculator";

export default function Page() {
  const initialInput: CalculatorInput = {
    desiredMonthlyIncome: 10000,
    lowestMonthlyRevenue: 25000,
    commissionTier: 50,
    businessAge: "6-24m",
    accountType: "business",
    ficoScore: 680,
    nsfProfile: "0-5",
    stateCode: "DC",
  };

  const initialResult = runCalculator(initialInput);

  return (
    <CalculatorShell initialInput={initialInput} initialResult={initialResult} />
  );
}