Pasted text(10).txt
Document

https://claude.ai/share/45836b92-4b43-4c3d-abad-9c1ee204731d

that is my claude chat link

Supervity_FDE_Assessment.pdf
PDF
for more reference i would like to share my pdf also
Pasted text(20260821-153557).txt
Document

Perfect. ✅ This test is working too.

Your chatbot found 10 PO lines with a GR but no IR, which is a strong reconciliation scenario for the demo.

One useful observation: the previous question asked for unmatched receipts over $1,000, so it returned 9 records. This broader question returns 10, because it also includes:

PO 4500000015 line 3
GR 5000000035
$131.58

That makes sense because this second query has no $1,000 threshold.

Now do the next test

Enter:

Are there any quantity mismatches for Everline Logistics?

Send me the chatbot's answer.

Then we'll test:

What's the total PO value for vendor Acme Industrial Supplies?

After those two, we'll have tested the major scenarios and can move on to making the app presentation-ready for your 5-minute Supervity demo.

Found 7 quantity mismatch(es):

PO 4500000001 line 1: GR=60, IR=0, difference=60
PO 4500000018 line 3: GR=47, IR=0, difference=47
PO 4500000018 line 2: GR=15, IR=30, difference=-15
PO 4500000002 line 3: GR=89, IR=102, difference=-13
PO 4500000018 line 1: GR=63, IR=76, difference=-13
PO 4500000004 line 1: GR=61, IR=63, difference=-2
PO 4500000012 line 1: GR=96, IR=97, difference=-1

Great — this test also works. ✅

The chatbot found 7 quantity mismatches for Everline Logistics, including:

PO 4500000001 line 1 → GR 60 vs IR 0
PO 4500000018 line 3 → GR 47 vs IR 0
PO 4500000018 line 2 → GR 15 vs IR 30
PO 4500000002 line 3 → GR 89 vs IR 102
PO 4500000018 line 1 → GR 63 vs IR 76
PO 4500000004 line 1 → GR 61 vs IR 63
PO 4500000012 line 1 → GR 96 vs IR 97

This is particularly good for your demo because it demonstrates that the chatbot isn't just doing simple lookup—it can perform aggregation and comparison of GR vs IR quantities.

One more test

Enter:

What's the total PO value for vendor Acme Industrial Supplies?

Send me the result.

After that, stop testing for a moment. I'll help you with the next important phase:

Check the chatbot's results for correctness.
Fix any weaknesses in the offline implementation.
Improve the UI so it looks professional.
Add proper ambiguous-question handling.
Add a clear "Demo Mode / Mock SAP Data" indication.
Prepare the README.
Prepare your 5-minute Supervity demo script based directly on the assessment requirements.

You're now getting the core functionality working, which is the hardest part.

Add a clear "Demo Mode / Mock SAP Data" indication.
Prepare the README.
Prepare your 5-minute Supervity demo script based directly on the assessment requirements. do this

Done. I prepared all three pieces based on the Supervity Problem 8 requirements. The assessment specifically asks for a working chatbot, a short README covering setup/assumptions, and a ~5-minute demo structured around architecture, live walkthrough, and a design tradeoff.

1. Demo Mode / Mock SAP Data

I prepared a replacement streamlit_app.py that adds a prominent:

🧪 DEMO MODE / MOCK SAP DATA

banner and makes the loaded dataset counts more visible.

Download the updated streamlit_app.py

Replace your current:

app\streamlit_app.py

with this downloaded file.

2. README

I prepared a complete assessment-focused README covering:

Problem statement
Architecture
Mock data
Tech stack
Grounding approach
Read-only SQL safety
Demo-mode decision
Setup instructions
Test questions
Ambiguity handling
Design tradeoff
Limitations
Repository structure

Download the prepared README.md

Replace your project's:

README.md

with it.

3. 5-minute demo script

I also prepared the exact talk track, including what to say and what to click/type during the demo.

Download the 5-minute DEMO_SCRIPT.md

The structure is:

Time	Demo
0:00–0:20	Introduction
0:20–2:00	Architecture + stack
2:00–2:40	Show mock SAP data
2:40–3:30	$1,000 unmatched-receipt query
3:30–4:00	GR without IR
4:00–4:20	Quantity mismatch
4:20–5:00	Design tradeoff

This directly follows the assessment's suggested ~2 min architecture, ~2 min live walkthrough, and ~1 min design tradeoff structure.

One thing I deliberately changed

I would not describe the current version as LLM-powered in the demo. We're currently using the offline deterministic layer because you don't have an Anthropic API key configured.

Instead, say:

“For this assessment demo, I chose a deterministic offline natural-language query layer so the application is fully reproducible without an external API dependency.”

That's honest and defensible.

If you later get an API key, we can restore the Claude NL→SQL layer without throwing away the database/UI architecture.

Next: replace the two files and app\streamlit_app.py, restart Streamlit, and verify that the new DEMO MODE / MOCK SAP DATA banner appears. 

streamlit_app.py
Code
README.md
Document
DEMO_SCRIPT.md
Document

Library
/
README.md
SAP-Style Data Reconciliation Chatbot

A lightweight SAP-style reconciliation chatbot built for the Supervity Forward Deployed Engineer assessment — Problem 8: SAP-Style Data Reconciliation Chatbot.

Demo Mode / Mock SAP Data

This submission uses synthetic/mock Purchase Order and GR/IR data. No real SAP system or production data is connected.

Problem

The goal is to let a user ask natural-language questions about purchase orders, goods receipts (GR), and invoice receipts (IR), and receive answers grounded in a queryable data layer.

Example questions:

Which POs have unmatched receipts over $1,000?
Show me all PO lines that have a goods receipt but no invoice.
Are there any quantity mismatches for Everline Logistics?
What's the total PO value for vendor Acme Industrial Supplies?
Which PO lines are fully matched between GR and IR?
Architecture
User question
      |
      v
Natural-language query layer
      |
      v
Read-only SQL
      |
      v
SQLite
  |        |
PO table  GR/IR table
      |
      v
Actual query results
      |
      v
Grounded answer
      |
      +--> SQL + raw rows shown in the UI

The important design principle is that the answer is based on records returned from the queryable data layer rather than invented values.

Data

The demo loads two CSV files:

data/po_table.csv — 36 PO line records
data/gr_ir_table.csv — 56 GR/IR document records

The data contains matched records and reconciliation exceptions such as:

GR with no corresponding IR
IR with no corresponding GR
quantity mismatches
amount/value differences
Tech Stack
Python 3.11
Streamlit
SQLite
Pandas
Python dotenv
Deterministic offline/demo NL-to-SQL layer
Demo-mode decision

The current demo configuration deliberately does not require an external LLM API key. This makes the application reproducible and avoids dependency on network access during the live demo.

The natural-language examples in the UI map to parameterized/read-only SQL patterns against the synthetic SQLite dataset.

For an LLM-backed production version, the natural-language layer can be replaced with an LLM while retaining the same database and read-only execution boundary.

Safety / Grounding

The database layer exposes a read-only query function and rejects non-SELECT statements.

The UI also exposes:

the SQL used for the answer
the raw rows returned by SQLite

This provides a visible audit trail for the demo.

Setup
1. Create/activate the environment

Windows PowerShell:

cd C:\Users\s\Downloads\sap-recon-chatbot\sap-recon-chatbot
.\venv\Scripts\Activate.ps1

If activation is inconvenient, use the environment's Python directly:

.\venv\Scripts\python.exe -m streamlit run .\app\streamlit_app.py
2. Install dependencies
python -m pip install -r requirements.txt
3. Run
python -m streamlit run app\streamlit_app.py

Then open the Local URL shown by Streamlit, normally:

http://localhost:8501
Demo Test Cases
Test 1 — threshold + unmatched receipt

Question

Which POs have unmatched receipts over $1,000?

Expected behavior: identify GR records above the threshold with no corresponding IR on the same PO line.

The current mock dataset returns 9 records for this interpretation.

Test 2 — GR without IR

Question

Show me all PO lines that have a goods receipt but no invoice.

The current mock dataset returns 10 records.

Test 3 — quantity reconciliation

Question

Are there any quantity mismatches for Everline Logistics?

The current mock dataset returns 7 mismatches.

Test 4 — aggregation

Question

What's the total PO value for vendor Acme Industrial Supplies?

This demonstrates aggregation rather than simple row lookup.

Handling Ambiguity

The application should make its interpretation explicit when a question is underspecified.

For example, “unmatched receipts” is interpreted in this demo as:

a GR exists for a PO line but no corresponding IR exists for that PO line.

If a user asks for an unmatched receipt without specifying a threshold, the application asks for a threshold rather than silently inventing one.

Design Tradeoff

I prioritized a small, reproducible demo over a larger production architecture.

A production implementation would likely add:

SAP/OData or other enterprise data connectors
authentication and authorization
a stronger SQL parser/validator
query logging and observability
schema/version management
richer reconciliation rules
configurable business definitions for “matched” and “unmatched”
an LLM gateway with retries, rate limits, and evaluation tests

For this assessment, SQLite + Streamlit keeps the end-to-end flow easy to inspect and demonstrate.

Repository Structure
sap-recon-chatbot/
├── app/
│   ├── db.py
│   ├── llm.py
│   └── streamlit_app.py
├── data/
│   ├── generate_mock_data.py
│   ├── gr_ir_table.csv
│   └── po_table.csv
├── .env.example
├── README.md
└── requirements.txt
Limitations

This is an assessment/demo implementation using synthetic data. It is not connected to a real SAP environment and should not be treated as a production reconciliation system.

The current offline natural-language layer supports a defined set of demo question patterns. Extending the supported language coverage is straightforward by adding additional query patterns or replacing the layer with an LLM-backed translator.

Assessment Demo

The 5-minute demo is structured as:

~2 minutes: architecture and stack
~2 minutes: live application walkthrough
~1 minute: one design tradeoff

See DEMO_SCRIPT.md for the prepared talk track.