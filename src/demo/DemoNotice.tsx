const REPO = "https://github.com/mazenwalid1/finance-tracker";
const link = "inline-flex min-h-11 items-center font-medium text-brand underline-offset-4 hover:underline";

export function DemoNotice() {
  return (
    <aside
      aria-label="About this demo"
      className="flex flex-wrap items-center gap-x-4 bg-brand-soft px-5 py-1 text-sm sm:px-8 lg:mb-6 lg:rounded-2xl lg:px-5"
    >
      <p className="py-2">
        Demo with made-up data
        <span className="max-sm:hidden">. Reload to start again.</span>
      </p>
      <span className="flex gap-x-5 max-sm:ml-auto">
        <a href={`${REPO}#install-on-android`} className={link}>
          Get the app
        </a>
        <a href={REPO} className={link}>
          Code
        </a>
      </span>
    </aside>
  );
}
