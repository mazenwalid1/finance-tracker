import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { BudgetsProvider } from "./features/budgets/BudgetsProvider";
import { PeopleProvider } from "./features/people/PeopleProvider";
import { TransactionsProvider } from "./context/TransactionsContext";
import { openStorage } from "./lib/storage";

await openStorage();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TransactionsProvider>
      <PeopleProvider>
        <BudgetsProvider>
          <App />
        </BudgetsProvider>
      </PeopleProvider>
    </TransactionsProvider>
  </StrictMode>,
);
