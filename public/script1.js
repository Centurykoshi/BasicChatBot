"use strict";
const form = document.querySelector("#composer");
const input = document.querySelector("#custom-input");
const chat = document.querySelector("#chatbox");
const status = document.querySelector("#status");
const send = form.querySelector("button");
const badge = document.querySelector("#badge");
const live = document.querySelector("#live");
const control = document.querySelector("#live-control");
let busy = false;

function demonstrate(prompt) {
    const value = prompt.toLowerCase();
    if (value.includes("flexbox")) return "Flexbox lays items out in one direction. Start with display: flex on the parent. Use gap between items, justify-content along the main axis, and align-items across it.";
    if (/javascript|example|code/.test(value)) return "Here is a prepared JavaScript example that doubles three values:\n\nconst doubled = [1, 2, 3].map(n => n * 2);\nconsole.log(doubled); // [2, 4, 6]";
    if (/what can|help/.test(value)) return "Try ‘Explain CSS flexbox’ or ‘Show a JavaScript example’. This demo doesn’t generate answers; it lets you try the composer and read a prepared reply.";
    return "The local demo doesn’t answer general questions. Try a sample above, or ask someone running the server to enable live chat.";
}

function append(text, author, style) {
    const bubble = document.createElement("div");
    bubble.className = "message " + style;
    const heading = document.createElement("strong");
    heading.textContent = author;
    const content = document.createElement("div");
    content.textContent = text;
    bubble.append(heading, content);
    chat.append(bubble);
    bubble.scrollIntoView({ block: "nearest" });
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || busy) return;
    const useLive = live.checked && !control.hidden;
    append(message, "You", "user");
    input.value = "";
    status.textContent = "";
    if (!useLive) {
        append(demonstrate(message), "Local demo · prepared reply", "assistant");
        input.focus({preventScroll:true});
        return;
    }
    busy = true;
    send.disabled = true;
    status.textContent = "Waiting for Gemini…";
    try {
        const result = await fetch("/api/chat", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message})});
        if (!result.ok) throw new Error("Live reply unavailable");
        const data = await result.json();
        append(data.reply, "Gemini · live reply", "assistant");
        status.textContent = "";
    } catch {
        status.textContent = "Live reply unavailable. Try again or turn off Gemini in How this chat works.";
        if (!input.value) input.value = message;
    } finally {
        busy = false;
        send.disabled = false;
        input.focus({preventScroll:true});
    }
});

document.querySelectorAll("[data-example]").forEach(button => button.addEventListener("click", () => {
    input.value = button.dataset.example;
    input.focus();
}));
input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        form.requestSubmit();
    }
});
live.addEventListener("change", () => { badge.textContent = live.checked ? "Gemini · live" : "Local demo"; });
fetch("/api/status").then(r => r.ok && r.json()).then(info => {
    if (info?.liveAvailable) {
        control.hidden = false;
        document.querySelector("#availability").textContent = "Live chat is available on this local server. It is off until you opt in.";
    }
}).catch(() => {});
