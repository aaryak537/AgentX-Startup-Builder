const conversations = new Map();
const MAX_TURNS = 12;

function saveMemory(userId, message, response) {
    if (!userId) return;
    const history = conversations.get(userId) || [];
    history.push({ user: message, assistant: response, time: new Date().toISOString() });
    conversations.set(userId, history.slice(-MAX_TURNS));
}

function getMemory(userId) {
    return (conversations.get(userId) || []).slice();
}

function clearMemory(userId) {
    conversations.delete(userId);
}

module.exports = { saveMemory, getMemory, clearMemory };
