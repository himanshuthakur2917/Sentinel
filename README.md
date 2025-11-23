# 🛡️ Sentinel
### The AI-Powered Intelligent Reminder System

![Next.js](https://img.shields.io/badge/Next.js-14-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue) ![OpenAI](https://img.shields.io/badge/AI-Powered-green) ![Tailwind](https://img.shields.io/badge/Tailwind-CSS-38bdf8)

> **Team:** Asterisk Innovator  
> **Contributor:** Himanshu Thakur

---

## 💡 Overview
**Sentinel** is a smart reminder system built to solve the "static list" problem. Traditional to-do apps require manual entry and strict formatting. Sentinel uses **Artificial Intelligence** to bridge the gap between natural human speech and structured digital tasks.

Whether you type a quick note or speak into the microphone, Sentinel parses your intent, extracts dates and locations, and ensures you never forget a task by delivering reminders via **Push, Email, and WhatsApp**.

---

## 🚩 The Problem
* **Manual Friction:** Users avoid reminder apps because setting up dates, times, and recurrence rules manually is tedious.
* **Unstructured Input:** Voice assistants often fail to capture the specific *nuance* of a task (e.g., "remind me every second Tuesday").
* **Lack of Context:** Basic apps don't understand natural language context like location triggers or intent.

## 🚀 The Solution
Sentinel removes the friction by utilizing **LLMs (Large Language Models)** to:
1.  **Listen:** Capture voice input with live browser-based or server-side transcription.
2.  **Understand:** Parse freeform text into strict JSON schemas (Title, Due Date, Recurrence Rule, Location).
3.  **Act:** Schedule notifications across the channels that actually reach the user.

---

## 🌟 Key Features

### 🎙️ Intelligent Voice Capture
* **Hybrid Transcription:** Prioritizes browser `SpeechRecognition` for instant feedback, with a fallback to OpenAI's Whisper API for high-fidelity server-side transcription.
* **Live Preview:** Users see their speech converted to text in real-time.

### 🧠 AI Intent Parsing
* **Schema Generation:** Powered by `src/lib/aiReminder.ts`, the app forces the AI to output a strict JSON schema.
* **Smart Extraction:** Automatically detects:
    * Task Title & Description
    * Due Dates (converted to ISO)
    * Recurrence (converted to standard RRULE format)
    * Location Triggers

### 📢 Multi-Channel Delivery
Don't just get a notification; get it where you look.
* **Push Notifications** (Web)
* **Email** (via Resend)
* **WhatsApp** (via Twilio)

---

## 🛠️ Tech Stack

| Category | Technologies |
| :--- | :--- |
| **Framework** | Next.js (App Router), React 19 |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS, UI Primitives |
| **AI & LLM** | Vercel AI SDK, OpenAI API (`gpt-4o` / `whisper`) |
| **Database & Auth** | Supabase |
| **Messaging** | Resend (Email), Twilio (WhatsApp) |

---

## ⚙️ How It Works (Architecture)

1.  **Input:** User opens the `VoiceInputModal` and speaks.
2.  **Transcription:** Audio is transcribed locally or sent to `/api/transcribe`.
3.  **Extraction:** The text is sent to `/api/extract`. The AI parses the natural language (e.g., "Pay rent every month starting tomorrow") into a structured JSON object.
4.  **Validation:** The user reviews the AI-generated summary in a friendly UI modal.
5.  **Scheduling:** Upon confirmation, the data is posted to `/api/reminders`, persisting it to Supabase and triggering the notification job.

### 📂 Key Files for Judges
If you are reviewing the code, check these files for the core logic:
* `src/lib/aiReminder.ts` → **The Brain.** Contains the Zod schema and AI prompt logic.
* `src/components/voice-input-modal.tsx` → **The Interface.** Handles the hybrid voice recording logic.
* `src/app/api/extract/route.ts` → **The Bridge.** Connects the frontend to the AI parser.

---

## ⚡ Getting Started

Follow these steps to run Sentinel locally.

### Prerequisites
* Node.js (v18+)
* npm / yarn / pnpm

### 1. Clone & Install
```bash
git clone <repository-url>
cd sentinel
npm install