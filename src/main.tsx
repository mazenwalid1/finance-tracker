import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { BudgetsProvider } from "./features/budgets/BudgetsProvider";
import { MonthStartProvider } from "./features/month-start/MonthStartProvider";
import { PeopleProvider } from "./features/people/PeopleProvider";
import { TransactionsProvider } from "./context/TransactionsContext";
import { getDemoItems } from "./demo/demoData";
import { isDemo } from "./demo/isDemo";
import { openDemoStorage, openStorage } from "./lib/storage";

if (isDemo) {
  openDemoStorage(getDemoItems(new Date()));
} else {
  await openStorage();
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TransactionsProvider>
      <PeopleProvider>
        <BudgetsProvider>
          <MonthStartProvider>
            <App />
          </MonthStartProvider>
        </BudgetsProvider>
      </PeopleProvider>
    </TransactionsProvider>
  </StrictMode>,
);
