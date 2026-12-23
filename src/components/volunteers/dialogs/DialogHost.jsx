import { usePlanner } from "../../../hooks/usePlanner.js";
import { ContactAdmin } from "../controls.jsx";
import {
  EmailRequestDialog,
  NoticeDialog,
  PasswordDialog,
  RecoveryCodeDialog,
  RecoveryCodeResultDialog,
  RecoveryDialog,
} from "./AccountDialogs.jsx";
import { ChooseCoverDialog, SwapDialog } from "./CoverDialogs.jsx";
import MeetingDetailDialog from "./MeetingDetailDialog.jsx";
import {
  ChurchMeetingDialog,
  CleanseSeriesDialog,
  DeleteSeriesDialog,
  OccurrenceDialog,
  TeamSetupDialog,
} from "./MeetingDialogs.jsx";
import MeetingOverviewDialog from "./MeetingOverviewDialog.jsx";
import ParticipationDialog from "./ParticipationDialog.jsx";
import { ApprovalDialog, AuditDialog, DeclineAccountDialog, MemberDialog, RolesDialog } from "./PeopleDialogs.jsx";
import QuickVolunteerDialog from "./QuickVolunteerDialog.jsx";

function EmailSentDialog({ title, message }) {
  return (
    <NoticeDialog title={title}>
      <p>{message}</p>
      <p>
        <ContactAdmin /> if you need help.
      </p>
    </NoticeDialog>
  );
}

// Dialogs that only make sense once the planner data has loaded.
const PLANNER_DIALOGS = {
  detail: MeetingDetailDialog,
  overview: MeetingOverviewDialog,
  "quick-volunteer": QuickVolunteerDialog,
  "church-meeting": ChurchMeetingDialog,
  occurrence: OccurrenceDialog,
  "delete-series": DeleteSeriesDialog,
  "cleanse-series": CleanseSeriesDialog,
  "team-setup": TeamSetupDialog,
  "choose-cover": ChooseCoverDialog,
  swap: SwapDialog,
  member: MemberDialog,
  "approve-account": ApprovalDialog,
  "decline-account": DeclineAccountDialog,
  participation: ParticipationDialog,
  roles: RolesDialog,
  audit: AuditDialog,
  password: PasswordDialog,
  "recovery-code": RecoveryCodeDialog,
  "recovery-code-result": RecoveryCodeResultDialog,
};

// Dialogs also used from the sign-in screen.
const ACCOUNT_DIALOGS = {
  "email-request": EmailRequestDialog,
  recovery: RecoveryDialog,
  notice: EmailSentDialog,
};

/** Renders the one open planner dialog. */
export default function DialogHost() {
  const { dialog, model } = usePlanner();
  if (!dialog) return null;
  const { type, key, ...props } = dialog;
  const Dialog = ACCOUNT_DIALOGS[type] || (model && PLANNER_DIALOGS[type]);
  return Dialog ? <Dialog key={key} {...props} /> : null;
}
