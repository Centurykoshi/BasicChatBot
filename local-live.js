"use strict";
// Only served by the opt-in loopback Node server; not part of the public site.
window.localLiveChat = async function (message) {
    const result = await fetch("/api/chat", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({message}),
    });
    if (!result.ok) throw new Error("Live reply unavailable");
    return (await result.json()).reply;
};
