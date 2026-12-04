import { ParsedDocumentInput } from '../engine/documentParser';

export const ILLUSTRATIVE_DEMO_CORPUS: ParsedDocumentInput[] = [
  {
    fileName: 'EU_GDPR_2016_679_Selected_Articles.txt',
    fileType: 'TXT',
    jurisdiction: 'European Union',
    statuteTitle: 'Regulation (EU) 2016/679 (General Data Protection Regulation — Illustrative Excerpt)',
    isDemoSample: true,
    rawText: `[Page 1]
Article 5 — Principles relating to processing of personal data
1. Personal data shall be:
(a) processed lawfully, fairly and in a transparent manner in relation to the data subject ('lawfulness, fairness and transparency');
(b) collected for specified, explicit and legitimate purposes and not further processed in a manner that is incompatible with those purposes ('purpose limitation');
(c) adequate, relevant and limited to what is necessary in relation to the purposes for which they are processed ('data minimisation');
(e) kept in a form which permits identification of data subjects for no longer than is necessary for the purposes for which the personal data are processed ('storage limitation').

[Page 2]
Article 17 — Right to erasure ('right to be forgotten')
1. The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay and the controller shall have the obligation to erase personal data without undue delay where one of the following grounds applies:
(a) the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed;
(b) the data subject withdraws consent on which the processing is based and where there is no other legal ground for the processing;
(d) the personal data have been unlawfully processed.
3. Paragraphs 1 and 2 shall not apply to the extent that processing is necessary:
(b) for compliance with a legal obligation which requires processing by Union or Member State law to which the controller is subject.

[Page 3]
Article 33 — Notification of a personal data breach to the supervisory authority
1. In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority competent in accordance with Article 55, unless the personal data breach is unlikely to result in a risk to the rights and freedoms of natural persons.
2. The processor shall notify the controller without undue delay after becoming aware of a personal data breach.

[Page 4]
Article 44 — General principle for transfers
Any transfer of personal data which are undergoing processing or are intended for processing after transfer to a third country or to an international organisation shall take place only if, subject to the other provisions of this Regulation, the conditions laid down in this Chapter are complied with by the controller and processor, including for onward transfers of personal data from the third country or an international organisation to another third country or to another international organisation.

[Page 5]
Article 46 — Transfers subject to appropriate safeguards
1. In the absence of a decision pursuant to Article 45(3), a controller or processor may transfer personal data to a third country or to an international organisation only if the controller or processor has provided appropriate safeguards, and on condition that enforceable data subject rights and effective legal remedies for data subjects are available.
2. The appropriate safeguards referred to in paragraph 1 may be provided for, without requiring any specific authorisation from a supervisory authority, by standard data protection clauses adopted by the Commission.`,
  },
  {
    fileName: 'India_RBI_Localization_and_CERTIn_Directions_Excerpt.txt',
    fileType: 'TXT',
    jurisdiction: 'India',
    statuteTitle: 'RBI Storage of Payment System Data Directive (2018) & CERT-In Directions (2022) — Illustrative Excerpt',
    isDemoSample: true,
    rawText: `[Page 1]
Clause 2 — Storage of Payment System Data in India (RBI/2017-18/153)
(i) All system providers shall ensure that the entire data relating to payment systems operated by them are stored in a system only in India. This data should include the full end-to-end transaction details / information collected / carried / processed as part of the message / payment instruction.
(ii) For the foreign leg of the transaction, if any, the data can also be stored in the foreign country, if required.
(iii) Where processing of payment transactions is done abroad, the data should be deleted from the systems abroad and brought back to India not later than the one business day or 24 hours from payment processing, whichever is earlier.

[Page 2]
Clause 3 — Supervisory Audit and Inspection Access
System providers shall submit a System Audit Report (SAR) conducted by a CERT-In empanelled auditor confirming compliance with data localization requirements, and shall provide unrestricted supervisory inspection access to payment system records stored within India upon demand by the Reserve Bank of India.

[Page 3]
Section 4 — Mandatory Cyber Security Incident Reporting (CERT-In Directions No. 20(3)/2022)
Any service provider, intermediary, data centre, body corporate and Government organisation shall mandatorily report cyber incidents to CERT-In within 6 hours of noticing such incidents or being brought to notice about such incidents.

[Page 4]
Section 5 — Maintenance of ICT System Logs in Indian Jurisdiction
All service providers, intermediaries, data centres, body corporate and Government organisations shall enable logs of all their ICT systems and maintain them securely for a rolling period of 180 days and the same shall be maintained within the Indian jurisdiction. These should be provided to CERT-In along with reporting of any incident or when ordered / directed by CERT-In.`,
  },
  {
    fileName: 'US_SEC_Rule_17a4_and_CCPA_Excerpt.txt',
    fileType: 'TXT',
    jurisdiction: 'United States',
    statuteTitle: 'SEC Rule 17a-4 (17 CFR § 240.17a-4) & California Consumer Privacy Act (CCPA) — Illustrative Excerpt',
    isDemoSample: true,
    rawText: `[Page 1]
Rule 17a-4(a) — Six-Year Preservation of Financial Records
Every member, broker or dealer subject to § 240.17a-3 must preserve for a period of not less than six years, the first two years in an easily accessible place, all records required to be made pursuant to paragraphs (a)(1), (a)(2), (a)(3), (a)(5), (a)(21), (a)(22), and analogous records created pursuant to paragraph (e) of § 240.17a-3.

[Page 2]
Rule 17a-4(f)(2) — Immutable Audit-Trail Electronic Recordkeeping
An electronic recordkeeping system must preserve the records for the duration of their applicable retention periods in a manner that maintains a complete time-stamped audit trail that includes all modifications to and deletions of a record or any part thereof, or alternatively preserve the records exclusively in a non-rewriteable, non-erasable format (WORM).

[Page 3]
Rule 17a-4(j) — Prompt Production to Securities Regulators
Every member, broker or dealer must furnish promptly to a representative of the Commission legible, true, complete, and current copies of those records of the member, broker or dealer that are required to be preserved under this section, or any other records of the member, broker or dealer subject to examination, in a reasonably usable electronic format.

[Page 4]
Section 1798.105 — California Consumer Right to Delete Personal Information
(a) A consumer shall have the right to request that a business delete any personal information about the consumer which the business has collected from the consumer.
(c) A business that receives a verifiable consumer request from a consumer to delete the consumer's personal information shall delete the consumer's personal information from its records and notify any service providers or contractors to delete the consumer's personal information, except where retention is necessary to comply with a legal obligation.`,
  },
];

export const ILLUSTRATIVE_DEMO_FEATURE = {
  title: 'Global Cross-Border FinTech Settlement & Real-Time Fraud Analytics Platform',
  description:
    'A unified multi-region payment settlement and fraud-scoring platform serving customers in the European Union, India, and the United States. The proposed design replicates full end-to-end payment transactions, KYC identity records, and ICT security logs in real time to a centralized US analytics warehouse for machine-learning fraud scoring, enforces immutable 6-year WORM ledger retention with remote SEC examiner download access, provides a self-service customer account deletion button, and routes security incident notifications through a single 48-hour global SOC review queue.',
};

export const ILLUSTRATIVE_DEMO_AMENDMENT = {
  simulatedJurisdiction: 'European Union',
  hypotheticalSectionLabel: 'Proposed Article 33a & 44a — Sovereign Financial Data Amendment (Simulated Draft)',
  effectiveDate: '2027-01-01',
  clauseText:
    'Financial payment controllers operating within the European Union shall notify the competent supervisory authority of any suspected or confirmed payment data breach within 4 hours of detection, and shall prohibit any cross-border transfer of raw EU customer payment payloads or cryptographic pseudonymization keys outside the European Economic Area even where standard contractual clauses are executed.',
};
