export type LibraryEntry = {
  id: string;
  jurisdiction: string;
  instrument: string;
  citation: string;
  topic: string;
  text: string;
  fictional: boolean;
};

/** Demo library. Real excerpts are shortened and must be checked against the official text;
 * the Meridia statute is fictional and exists only so the demo has a second regime. */
export const LIBRARY: LibraryEntry[] = [
  {
    id: "eu-17-1",
    jurisdiction: "European Union (GDPR, demo excerpt)",
    instrument: "Regulation (EU) 2016/679",
    citation: "Article 17(1)",
    topic: "Right to erasure",
    text: "Article 17(1). The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay and the controller shall have the obligation to erase personal data without undue delay where one of the following grounds applies: (a) the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed.",
    fictional: false,
  },
  {
    id: "eu-17-3",
    jurisdiction: "European Union (GDPR, demo excerpt)",
    instrument: "Regulation (EU) 2016/679",
    citation: "Article 17(3)(b)",
    topic: "Exception to erasure",
    text: "Article 17(3). Paragraphs 1 and 2 shall not apply to the extent that processing is necessary: (b) for compliance with a legal obligation which requires processing by Union or Member State law to which the controller is subject.",
    fictional: false,
  },
  {
    id: "eu-33-1",
    jurisdiction: "European Union (GDPR, demo excerpt)",
    instrument: "Regulation (EU) 2016/679",
    citation: "Article 33(1)",
    topic: "Breach notification",
    text: "Article 33(1). In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority.",
    fictional: false,
  },
  {
    id: "mer-12",
    jurisdiction: "Republic of Meridia (fictional demo statute)",
    instrument: "Financial Records Integrity Act (fictional)",
    citation: "Section 12",
    topic: "Record retention",
    text: "Section 12. A regulated entity shall retain every customer transaction record, including the identity of the customer, in unaltered and readable form for a period of not less than seven years from the date of the transaction.",
    fictional: true,
  },
  {
    id: "mer-14",
    jurisdiction: "Republic of Meridia (fictional demo statute)",
    instrument: "Financial Records Integrity Act (fictional)",
    citation: "Section 14",
    topic: "No deletion or alteration",
    text: "Section 14. A regulated entity shall not delete, anonymise or alter a retained record before the end of the retention period.",
    fictional: true,
  },
  {
    id: "mer-21",
    jurisdiction: "Republic of Meridia (fictional demo statute)",
    instrument: "Financial Records Integrity Act (fictional)",
    citation: "Section 21",
    topic: "Breach notification",
    text: "Section 21. A regulated entity shall notify the Financial Records Authority of any unauthorised access to retained records within seven days of discovering it.",
    fictional: true,
  },
];
