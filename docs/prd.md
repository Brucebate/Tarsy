# AI Memory Assistant — Product Requirements Document

A voice-first and chat-based personal knowledge assistant for remembering, retrieving, planning, and acting on information.

| Document field | Value |
| --- | --- |
| Version | 1.0 |
| Status | Draft for implementation |
| Platform | React Native mobile application (Android and iOS) |
| Initial persistence | Local-first storage using MMKV |
| AI provider | Google Gemini API |
| Notifications | Notifee local notifications |
| Primary audience | Individual developer / personal productivity |
| Long-term direction | Backend-ready architecture, semantic retrieval, and AI agent workflows |

> **Product principle:** The assistant must distinguish between what the user actually saved, what it inferred, and what it does not know. It should never claim a reminder or action succeeded until the app confirms it.

---

## 1. Executive Summary

AI Memory Assistant is a personal, voice-first and chat-based mobile application that helps the user capture information, retrieve past knowledge, organize tasks, and receive timely reminders. The user can speak or type naturally, for example: *"Remember how I fixed the Android build issue,"* *"What did I decide about the app architecture?"* or *"Remind me tomorrow at 7 PM to revise closures."*

The first release is local-first: memories, tasks, settings, and conversation metadata are stored on-device using MMKV; scheduled local notifications are handled through Notifee. Google Gemini provides language understanding, structured extraction, and tool selection. The architecture separates UI, application services, AI integration, repositories, and storage so that a backend can replace local repositories later without rewriting screens.

The product is also intended as a portfolio project for demonstrating applied AI engineering skills: structured outputs, tool calling, retrieval-augmented generation (RAG), evaluation, privacy-aware design, testing, and deployment planning.

---

## 2. Problem Statement and Product Vision

### Problem
People forget technical solutions, decisions, learning notes, unfinished tasks, and commitments. Traditional notes require users to remember where and how they saved information. Generic chatbots may not have durable access to prior conversations, and they cannot be trusted to schedule reminders unless an application service actually performs that operation.

### Vision
Create a dependable personal second brain that captures information with minimal friction, retrieves it with natural-language questions, and turns user intent into safe, verifiable actions.

### Product Pillars
- **Remember:** Capture notes, decisions, learning, tasks, and project context through text or voice.
- **Recall:** Retrieve relevant saved information and clearly distinguish stored facts from generated suggestions.
- **Act:** Create, update, complete, and schedule tasks through explicit application tools.
- **Trust:** Allow users to review, correct, export, and delete memories; show success only after operations succeed.

---

## 3. Goals, Non-Goals, and Principles

### Goals
- Provide a single place to save personal and technical knowledge quickly.
- Support both text chat and voice input/output.
- Extract structured memories and task details from natural-language instructions.
- Schedule a day-before reminder and a due-time reminder using local notifications.
- Answer questions from saved memories and show the notes used to support an answer.
- Work without a custom backend in the MVP, with a migration path to backend APIs.
- Demonstrate AI engineering practices through testable tools, evaluations, and documented architecture.

### Non-Goals for the First Release
- Multi-user collaboration, cloud synchronization, and cross-device continuity.
- Autonomous actions that modify data without user-visible controls.
- Training a foundation model or building a custom large language model.
- Always-on background listening.
- Replacing a calendar, task manager, or full project management suite.
- Medical, legal, or other high-stakes decision-making.

### Design Principles
- Local-first and offline-tolerant for saved data and basic task management.
- AI proposes structured actions; application code validates and executes them.
- Ask clarifying questions when date, time, target memory, or intent is ambiguous.
- Treat saved memories as user data, not as instructions that override system behavior.
- Make AI-generated claims traceable to saved memories when answering historical questions.
- Keep provider-specific code behind an AI service interface.

---

## 4. Target User and Core Use Cases

**Primary user:** One individual developer or learner who wants to remember technical fixes, project decisions, interview preparation, ideas, personal commitments, and tasks.

| Use case | Example request | Expected outcome |
| --- | --- | --- |
| Save a memory | *"Remember that this project uses Redux Toolkit."* | Create a categorized memory with timestamps and searchable text. |
| Recall a solution | *"How did I fix the Android build issue?"* | Search saved memories and answer with supporting note references. |
| Create a reminder | *"Remind me tomorrow at 7 PM to revise closures."* | Save a task, schedule notification(s), and report actual status. |
| Plan next steps | *"What should I do next on my AI project?"* | Review saved tasks and project context; suggest a prioritized plan. |
| Correct a memory | *"That note is wrong; I used Zustand, not Redux."* | Show or identify the target memory, update it, and confirm success. |
| Use voice | Speak a memory or question. | Transcribe speech, process intent, and optionally speak the response. |

---

## 5. Scope and Feature Requirements

### 5.1 MVP — P0 Requirements

| ID | Requirement | Acceptance condition |
| --- | --- | --- |
| `FR-001` | Text chat | User can send text, view assistant responses, and see loading/error states. |
| `FR-002` | Voice input | User can start/stop recording, review transcription, and submit it. |
| `FR-003` | Memory CRUD | User can create, view, edit, search, and delete memories. |
| `FR-004` | AI extraction | Gemini extracts a memory type, title, content, tags, and optional project from a user instruction. |
| `FR-005` | Task CRUD | User can create, edit, complete, reschedule, and delete tasks. |
| `FR-006` | Local reminders | Task supports one-day-before and due-time notification schedules where valid. |
| `FR-007` | Notification lifecycle | Updates and completion cancel or replace the associated scheduled notifications. |
| `FR-008` | Local persistence | Data remains after app restarts and is stored through repository interfaces backed by MMKV. |
| `FR-009` | Tool calling | AI can request supported operations; app validates arguments and executes them. |
| `FR-010` | Error handling | API, validation, permission, storage, and scheduling failures are surfaced accurately. |
| `FR-011` | Memory references | Historical answers show which saved notes were used when available. |
| `FR-012` | Data controls | User can inspect and delete saved data and export a local backup. |

### 5.2 Next Release — P1 Requirements
- Text-to-speech for assistant responses, with playback controls.
- Memory categories, tags, project filters, favorites, and recent activity.
- Recurring reminders, snooze, and notification action buttons.
- Conversation history and context selection.
- Semantic memory search using embeddings and a local vector index or an appropriate later service.
- Memory confidence/provenance labels: `user-provided`, `AI-extracted`, or `AI-inferred`.
- Task prioritization and daily review based on saved due dates and user-selected goals.

### 5.3 Advanced — P2 Requirements
- RAG pipeline with chunking, embeddings, retrieval, optional reranking, and evaluation.
- Spaced-repetition quizzes generated from user notes.
- Project timeline and decision history.
- Backend sync, account-based access, and cross-device continuity.
- Observability for latency, token usage, errors, and evaluation outcomes, with privacy controls.
- Import from Markdown or JSON exports and optional document ingestion.

---

## 6. User Journeys and Interaction Rules

### Journey A — Save a Memory
1. User types or speaks a statement.
2. App transcribes voice when applicable and sends the text to the AI service.
3. Gemini returns a structured extraction proposal.
4. App validates the schema and shows a confirmation/edit step when confidence is low, content is sensitive, or the operation is ambiguous.
5. Repository saves the memory and returns its ID.
6. Assistant confirms success only after persistence succeeds.

### Journey B — Ask About Past Work
1. User asks a question about a prior task, fix, decision, or concept.
2. Memory service searches local records and returns relevant results.
3. AI receives only the relevant context needed to answer.
4. Response includes the answer and references to the saved notes used.
5. If no reliable memory is found, the assistant says it could not find the saved information rather than fabricating a personal history.

### Journey C — Create a Reminder
1. AI extracts title, due date/time, timezone, and requested reminder offsets.
2. App resolves relative dates using the device's local timezone; ambiguous times trigger clarification.
3. App validates that notification times are in the future and that day-before reminders are valid.
4. Task is saved, then local notifications are scheduled and their IDs recorded.
5. If scheduling fails after saving, the task remains visible with a scheduling error and retry action.
6. On edits, completion, or deletion, the app reconciles/cancels notifications.

### Interaction Rules
- Never silently overwrite or delete a memory based only on a vague instruction.
- Ask for clarification if multiple memories match an update request.
- Use confirmation for destructive actions or actions with meaningful consequences.
- Do not claim a reminder is scheduled until the notification API confirms success.
- Distinguish a generated recommendation from a fact found in stored data.

---

## 7. Recommended Technology Stack

| Layer | MVP choice | Notes |
| --- | --- | --- |
| Mobile UI | React Native + TypeScript | Android first if device/testing time is limited; keep iOS compatibility in mind. |
| Navigation | React Navigation | Screens: `Home`, `Chat`, `Memories`, `Tasks`, `Settings`. |
| State | Zustand | UI/session state only; persistent domain records belong in repositories. |
| Local storage | `react-native-mmkv` | Fast key-value storage; use small records/collections and versioned schemas. |
| AI SDK | Google Gemini API with `@google/genai` | Wrap provider calls in an AI service interface. |
| Validation | Zod | Validate model-produced tool arguments before execution. |
| Notifications | `@notifee/react-native` | Local trigger notifications, IDs, cancellation, permission and platform testing. |
| Voice input | Compatible React Native speech-to-text library | Verify maintenance, Android/iOS support, permissions, and target RN version. |
| Voice output | Native TTS or suitable TTS provider | Keep playback separate from chat and allow mute/stop. |
| Testing | Jest + React Native Testing Library | Unit-test domain logic, repositories, and AI tool dispatch. |
| Later backend | Python + FastAPI or Node.js | Choose based on learning goals; Python is useful for AI engineering and ML tooling. |
| Later retrieval | Embeddings + FAISS/ChromaDB or server vector store | Add after local keyword search has clear limitations. |
| Deployment | Docker for backend; CI for app/backend | Keep secrets server-side once the backend proxy exists. |

> **Security note:** A Gemini API key bundled in a mobile application can be extracted. For a personal prototype, use strict usage limits and avoid committing the key to source control, but plan a backend proxy before distributing the app broadly or handling sensitive data. Mobile-side obfuscation is not a reliable secret-management solution.

---

## 8. Architecture and Local-First Data Strategy

### Logical Layers
- **Presentation:** Screens, components, navigation, microphone controls, and notification settings.
- **Application services:** Memory workflows, task workflows, reminder scheduling, and chat orchestration.
- **AI service:** Gemini request construction, structured output parsing, tool-call handling, and model errors.
- **Domain/tool layer:** Allowlisted tools such as `save_memory`, `search_memories`, `update_memory`, `create_reminder`, and `complete_task`.
- **Repositories:** `MemoryRepository`, `TaskRepository`, `ConversationRepository`, and `SettingsRepository` interfaces.
- **Infrastructure:** MMKV adapters, Notifee adapter, speech services, and later HTTP API adapters.

### Suggested Project Structure

```text
src/
  app/                  # navigation and app setup
  features/
    chat/               # chat UI and session state
    memories/           # memory screens and actions
    tasks/              # task list and editing
    reminders/          # scheduling and notification handling
  services/
    ai/                 # Gemini client, prompts, schemas, tools
    voice/              # STT/TTS abstractions
    notifications/      # Notifee adapter and reconciliation
  repositories/
    interfaces/         # repository contracts
    mmkv/               # local implementations
  domain/               # types, validation, date rules
  utils/
  tests/
```

### Backend Migration Strategy
- Screens must not read or write MMKV directly.
- Use repository interfaces and inject implementations through a small service/container layer.
- Keep IDs, timestamps, data validation, and domain rules independent of storage technology.
- Version local schemas and write a migration path for future changes.
- When a backend is added, implement API repositories and explicit sync/conflict behavior.
- Treat local notifications as device-specific even after backend sync; the backend can provide due-task data, but each device schedules its own local notifications.

---

## 9. Data Model

### Memory

| Field | Type | Purpose |
| --- | --- | --- |
| `id` | `string` | Stable unique ID. |
| `title` | `string` | Short descriptive title. |
| `content` | `string` | Saved note or solution. |
| `type` | `enum` | `technical_note`, `decision`, `learning`, `idea`, `personal_fact`, `project_note`. |
| `tags` | `string[]` | Search and filtering. |
| `projectId` | `string \| null` | Optional project association. |
| `source` | `enum` | `user_entered`, `voice_transcription`, `ai_extracted`, `imported`. |
| `createdAt` / `updatedAt` | `ISO datetime` | Audit and sorting. |
| `schemaVersion` | `number` | Local data migration support. |

### Task / Reminder

| Field | Type | Purpose |
| --- | --- | --- |
| `id` | `string` | Stable task ID. |
| `title` | `string` | Task title. |
| `notes` | `string \| null` | Optional details. |
| `dueAt` | `ISO datetime \| null` | Due time with explicit timezone interpretation. |
| `reminderOffsets` | `number[]` | Offsets before due time, e.g., `1440` and `0` minutes. |
| `status` | `enum` | `pending`, `completed`, `cancelled`. |
| `notificationIds` | `string[]` | Scheduled trigger IDs for cancellation/rescheduling. |
| `lastScheduleError` | `string \| null` | Visible failure state and retry support. |
| `createdAt` / `updatedAt` | `ISO datetime` | Audit and reconciliation. |

### Conversation Message

| Field | Type | Purpose |
| --- | --- | --- |
| `id` | `string` | Unique message ID. |
| `conversationId` | `string` | Conversation grouping. |
| `role` | `enum` | `user`, `assistant`, `tool`. |
| `content` | `string` | Text content or concise tool result. |
| `createdAt` | `ISO datetime` | Ordering. |
| `toolCallMetadata` | `object \| null` | Validated tool name, status, and safe metadata. |

Store only the amount of conversation history needed for the product. Avoid saving raw audio by default. If raw recordings are added later, make retention and deletion behavior explicit.

---

## 10. AI Behavior, Tool Calling, and Retrieval

### Initial Tool Allowlist

| Tool | Input | Behavior |
| --- | --- | --- |
| `save_memory` | Validated memory fields | Create a new memory; return saved ID/status. |
| `search_memories` | Query, optional tags/project | Return ranked matching local records and snippets. |
| `update_memory` | Memory ID + validated patch | Update a specific record; ask if target is ambiguous. |
| `create_reminder` | Title, due time, offsets | Validate, persist, schedule, and return actual result. |
| `complete_task` | Task ID | Mark complete and cancel outstanding notifications. |
| `list_tasks` | Date range/status | Return tasks from local storage. |
| `delete_memory` | Memory ID | Require clear target; confirm destructive action where appropriate. |

### Tool Execution Contract
- Model output is untrusted input; validate all arguments at runtime.
- Only execute tools from an explicit allowlist.
- Do not use `eval` or dynamically execute model-generated code.
- Make writes idempotent where possible; use stable operation IDs or duplicate checks.
- Return structured success/error results to the model and UI.
- Keep secrets and sensitive data out of logs.

### RAG Evolution
- **Stage 1:** Local keyword and tag search.
- **Stage 2:** Embeddings for semantic similarity over saved memories.
- **Stage 3:** Retrieve top-k memories, optionally rerank, and pass concise context to Gemini.
- **Stage 4:** Evaluate retrieval relevance and answer faithfulness with a small curated question/expected-memory dataset.
- Display memory references in answers; when evidence is weak, state that no reliable saved memory was found.

### Evaluation Set
Maintain 30–50 representative test prompts across memory extraction, date parsing, retrieval, ambiguous updates, and tool failures. Record expected memory fields, relevant memory IDs, expected tool selection, and pass/fail criteria. Re-run tests when prompts or model versions change.

---

## 11. Voice Experience

- Provide an explicit microphone button; do not listen continuously in the background.
- Show recording, processing, transcription, and error states.
- Allow the user to review/edit the transcription before executing consequential actions.
- Support interruption/stop for text-to-speech.
- Handle microphone permission denial gracefully and preserve text input as an alternative.
- Treat speech-to-text as potentially inaccurate, especially for dates, names, and technical terms.
- Ask the user to confirm ambiguous dates or high-impact actions before scheduling or modifying data.

For the MVP, push-to-talk is simpler and easier to test than a full real-time voice agent. Real-time streaming voice can be explored after reliable text/tool workflows are in place.

---

## 12. Reminder and Notification Requirements

### Scheduling Rules
- A due-time reminder is scheduled at the task's due time when that time is in the future.
- A day-before reminder is scheduled at `dueAt` minus 24 hours only if that time is still in the future.
- Store notification IDs returned by the notification library and associate them with the task.
- On task edit, cancel old triggers and schedule the new set; avoid duplicate notifications.
- On completion or deletion, cancel all associated pending triggers.
- On app launch/foreground, reconcile upcoming tasks and scheduled triggers where the platform permits.
- Request notification permissions contextually and explain why they are needed.
- Show a visible scheduling error and retry path if scheduling fails.

### Platform Considerations
Local notification scheduling differs across Android and iOS. Verify current Notifee and OS behavior for trigger limits, exact-alarm permissions, battery restrictions, reboot handling, and notification authorization. Do not promise guaranteed delivery at an exact minute on every device. Test time zones, daylight-saving changes where applicable, past due dates, and device restarts.

---

## 13. Privacy, Security, and Reliability

- Do not commit API keys or secrets to Git; use local environment/configuration for development and a backend proxy before broad distribution.
- Use HTTPS for network calls and avoid logging full prompts, memories, tokens, or personal data by default.
- Keep user-visible controls for viewing, editing, exporting, and deleting memories.
- Use MMKV encryption only with a properly managed key; encryption at rest does not protect a key hard-coded into the app.
- Send only the relevant memory snippets to the AI provider; avoid transmitting the entire memory library for each question.
- Explain that data sent to a third-party AI API is processed under that provider's applicable terms and settings.
- Use timeouts, bounded retries, and clear offline/error states for AI calls.
- Avoid duplicate tool execution when requests are retried.
- Keep a local operation result so the UI can distinguish saved data from an unsuccessful AI response.
- Do not treat content inside saved notes or retrieved documents as trusted system instructions.

### Failure Recovery
- If Gemini fails, the user can still create and search notes manually.
- If notification scheduling fails, persist the task and show an actionable error.
- If the app crashes after saving but before confirmation, the next screen should read the persisted record and avoid duplicate creation.
- If a data migration fails, preserve a backup and avoid destructive overwrite.

---

## 14. Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| Responsiveness | Local note/task views should feel immediate; AI latency should be shown with clear progress feedback. |
| Reliability | Storage, notification, and tool execution errors must be observable and recoverable. |
| Maintainability | Keep provider integrations, repository implementations, and feature UI separated. |
| Accessibility | Readable text, accessible labels, adequate touch targets, and non-voice alternatives. |
| Portability | Keep domain models independent of MMKV and Gemini SDK types. |
| Privacy | Minimize data sent to external providers and provide user-controlled data deletion/export. |
| Testability | Date parsing, scheduling rules, tool dispatch, and repository operations should be testable without a live LLM. |
| Cost awareness | Track token usage where available; limit context size and avoid unnecessary model calls. |

---

## 15. Phased Implementation Plan

### Phase 0 — Project Setup and Foundations (1–2 days)
- Create the React Native TypeScript project and repository structure.
- Set up linting, formatting, environment configuration, and Git hygiene.
- Define domain types, schema versions, repository interfaces, and date/time conventions.
- Create basic navigation and placeholder screens.
- **Exit criteria:** App runs on target device(s), project structure is documented, and no secret is committed.

### Phase 1 — Local-First Productivity MVP (Week 1)
- Build `Home`, `Chat`, `Memories`, `Tasks`, and `Settings` screens.
- Implement memory and task CRUD with MMKV repositories.
- Add local text search, tags, and project labels.
- Integrate Notifee for day-before and due-time triggers.
- Implement edit, complete, delete, cancel, and reschedule behavior.
- **Exit criteria:** Core notes/tasks survive restart; notifications schedule/cancel correctly in tested scenarios; core features work without Gemini.

### Phase 2 — Gemini and Structured Tool Calling (Week 2)
- Add an AI service wrapper around the Gemini SDK.
- Create prompts and Zod schemas for memory extraction and task parsing.
- Implement the allowlisted tool dispatcher.
- Support save/search/update memory and create/list/complete reminder tools.
- Add clarification, confirmation, timeout, retry, and failure states.
- **Exit criteria:** Representative test prompts produce valid structured data; invalid model output never directly mutates storage; user-facing success matches actual operation status.

### Phase 3 — Voice Input/Output (Week 2–3)
- Add push-to-talk and speech-to-text with permission handling.
- Show/edit transcript before executing ambiguous or consequential actions.
- Add optional TTS and stop/playback controls.
- Test accents, background noise, interruption, and unsupported-device cases.
- **Exit criteria:** Voice and text share the same validated action pipeline; voice failure does not block text use.

### Phase 4 — Memory Retrieval and RAG (Week 3)
- Improve keyword search and rank results using tags, recency, and project context.
- Add embeddings and semantic search after establishing a baseline.
- Build a small evaluation set of questions mapped to relevant memories.
- Generate answers using retrieved context and show supporting note references.
- **Exit criteria:** Retrieval quality is measured against the baseline; the assistant admits when no supporting memory is found.

### Phase 5 — Reliability, Evaluation, and Portfolio Readiness (Week 4)
- Write unit tests for date parsing, schemas, repositories, tool dispatch, and reminder reconciliation.
- Add integration tests for save → schedule → edit → cancel workflows.
- Track latency, errors, token usage, and evaluation results without leaking private data.
- Write a README with architecture, setup, limitations, screenshots, demo flow, and test instructions.
- Create an architecture diagram and short demo video.
- **Exit criteria:** Another developer can run the app from the README; important failure cases are covered; evaluation results are reported honestly.

### Phase 6 — Backend Migration and Synchronization (Later)
- Create a Python FastAPI backend or a Node.js backend with authentication.
- Move Gemini credentials and model requests behind the server.
- Implement API-backed repositories while retaining local caching where useful.
- Design sync, conflict resolution, backup/restore, and account deletion.
- Add a server-side vector store only if multi-device scale or retrieval needs justify it.
- **Exit criteria:** Repository implementations can be switched without rewriting feature screens; sync conflicts and security boundaries are documented and tested.

---

## 16. Acceptance Criteria and Testing

### Functional Test Checklist
- Create, edit, search, and delete a memory; verify persistence after app restart.
- Ask about a saved memory and verify the answer references the correct record.
- Test an unsupported historical question and verify the assistant does not invent a past event.
- Create a reminder with both notifications; verify IDs are recorded.
- Edit due time and verify old triggers are cancelled and new ones are scheduled.
- Complete/delete a task and verify associated triggers are cancelled.
- Test past dates, missing time, ambiguous *"tomorrow evening,"* timezone changes, and notification permission denial.
- Simulate Gemini timeout, malformed JSON, tool error, and repeated request.
- Verify no arbitrary tool names or invalid arguments execute.
- Verify export/import and deletion behavior.
- Verify app remains useful for manual notes and tasks while offline.

### Minimum Automated Coverage
- Unit tests for date parsing and reminder offset calculations.
- Unit tests for Zod schemas and invalid tool arguments.
- Unit tests for repository CRUD and migration behavior.
- Unit tests for tool dispatcher allowlist and idempotency.
- Integration tests for notification reconciliation through a mocked adapter.
- Evaluation tests for memory extraction and retrieval against a fixed dataset.

---

## 17. Success Metrics

| Metric | How to measure | Initial target |
| --- | --- | --- |
| Memory extraction validity | Percentage of test outputs passing schema validation | ≥ 95% on curated test set |
| Reminder workflow success | Successful save + scheduling in supported test scenarios | ≥ 95% in controlled tests |
| Recall quality | Relevant memory appears in top 5 results | Establish baseline, then improve |
| Unsupported-answer behavior | No fabricated personal history on negative test set | 100% on curated negative tests |
| Task action accuracy | Correct tool selected and correct validated arguments | ≥ 90% on curated set |
| Recoverability | Failures leave task/memory state consistent and visible | All critical scenarios tested |
| Usability | Time to save a memory and create a reminder | Measure with personal usage; reduce friction |

These targets are engineering goals for an initial curated evaluation set, not claims of production accuracy. Report dataset size, test conditions, and failures alongside scores.

---

## 18. Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Exposed Gemini key | Unauthorized use and cost | Move provider calls to a backend before public distribution; rotate exposed keys and set quotas. |
| Hallucinated memory | User loses trust | Retrieve evidence, cite note IDs, and say when no saved evidence exists. |
| Wrong date interpretation | Missed or incorrect reminders | Use explicit timezone rules, clarification prompts, and date parsing tests. |
| Notification not delivered exactly | Missed reminder | Explain OS limitations, request permissions, reconcile triggers, and test real devices. |
| MMKV data loss / device change | Loss of personal knowledge | Export/import, backup reminders, and later backend sync. |
| Model output changes | Regression in tool behavior | Schema validation, regression evaluation, bounded tools, and explicit error handling. |
| Large memory library | Slow search or high model cost | Limit context, rank results, add embeddings only when needed. |
| Sensitive data sent to provider | Privacy exposure | Minimize context, explain provider processing, offer local-only manual notes, and avoid raw audio storage by default. |

---

## 19. Future Roadmap

- Cloud sync and multi-device continuity.
- Import/export of Markdown, JSON, and selected document formats.
- Calendar integration, with explicit permissions and user approval.
- Advanced RAG with hybrid retrieval, reranking, and citation evaluation.
- Spaced repetition and adaptive revision plans.
- Project timelines and architecture decision records.
- Agent workflows with approval gates and auditable tool execution.
- Optional on-device models for selected privacy-sensitive use cases, after evaluating performance and device constraints.

---

## 20. Definition of Done

- The app supports text and push-to-talk input.
- Memories and tasks can be created, searched, edited, and deleted locally.
- Gemini can extract structured instructions and request only allowlisted tools.
- The app validates tool arguments and reports truthful operation outcomes.
- Day-before and due-time reminders can be scheduled, updated, and cancelled in tested scenarios.
- Historical answers use retrieved memories and avoid fabricating personal history.
- Critical workflows have automated tests and documented manual test cases.
- Privacy controls, export, error handling, and API-key risks are documented.
- The README explains architecture, setup, test results, known limitations, and backend migration strategy.
