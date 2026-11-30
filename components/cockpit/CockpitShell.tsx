import { CockpitSidebar } from "./CockpitSidebar";
import { CockpitTopbar } from "./CockpitTopbar";
import { HideBelowLgOnPersonnel } from "./HideBelowLgOnPersonnel";

type CockpitShellProps = {
  children: React.ReactNode;
  userEmail?: string | null;
  isOwner: boolean;
};

export function CockpitShell({
  children,
  userEmail,
  isOwner,
}: CockpitShellProps) {
  return (
    <div className="bg-[#03070B]">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:px-8">
        <HideBelowLgOnPersonnel>
          <CockpitSidebar />
        </HideBelowLgOnPersonnel>
        <div className="min-w-0 flex-1">
          <HideBelowLgOnPersonnel>
            <CockpitTopbar userEmail={userEmail} isOwner={isOwner} />
          </HideBelowLgOnPersonnel>
          <div className="min-h-[70vh]">{children}</div>
        </div>
      </div>
    </div>
  );
}
