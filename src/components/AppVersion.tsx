import { App } from "@capacitor/app";
import { useEffect, useState } from "react";

const NEWEST =
  "https://github.com/mazenwalid1/finance-tracker/releases/latest";

/** Android only. The app is offline, so the browser shows the newest version. */
export function AppVersion() {
  const [version, setVersion] = useState("");

  useEffect(() => {
    App.getInfo().then(
      (info) => setVersion(info.version),
      (error) => console.error("Failed to read the app version.", error),
    );
  }, []);

  return (
    <div>
      <p className="text-muted">
        {version && `You have version ${version}. `}
        Installing a newer version keeps your data.
      </p>
      <a
        href={NEWEST}
        target="_blank"
        rel="noreferrer"
        className="btn btn-quiet mt-4"
      >
        See the newest version
      </a>
    </div>
  );
}
