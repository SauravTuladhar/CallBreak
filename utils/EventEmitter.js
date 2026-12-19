class EventEmitter {
  constructor() {
    this.listeners = new Map();
  }

  on(event, handler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(handler);
  }

  off(event, handler) {
    if (this.listeners.has(event)) {
      const handlers = this.listeners.get(event);
      handlers.delete(handler);
      if (handlers.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  emit(event, ...args) {
    if (this.listeners.has(event)) {
      const handlers = this.listeners.get(event);
      handlers.forEach(handler => handler(...args));
    }
  }

  removeAllListeners() {
    this.listeners.clear();
  }
}

export { EventEmitter };