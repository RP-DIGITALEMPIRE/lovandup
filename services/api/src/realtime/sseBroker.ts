import type { ServerResponse } from 'node:http';

export interface RealtimeMessage {
  type: 'connected' | 'space.updated';
  spaceId: string;
  reason?: string;
  updatedAt: string;
}

/**
 * Broker temps réel SSE (Server-Sent Events) partagé entre Web, iOS et Android.
 * Chaque mutation sur un `spaceId` notifie immédiatement tous les appareils connectés du couple.
 */
export class SseBroker {
  private channels = new Map<string, Set<ServerResponse>>();

  subscribe(spaceId: string, res: ServerResponse): () => void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });

    let listeners = this.channels.get(spaceId);
    if (!listeners) {
      listeners = new Set();
      this.channels.set(spaceId, listeners);
    }
    listeners.add(res);

    const hello: RealtimeMessage = {
      type: 'connected',
      spaceId,
      updatedAt: new Date().toISOString(),
    };
    res.write(`event: connected\ndata: ${JSON.stringify(hello)}\n\n`);

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) res.write(': ping\n\n');
    }, 25_000);
    // Empêche le timer de maintien SSE de bloquer l'arrêt gracieux du processus Node
    (heartbeat as unknown as { unref?: () => void }).unref?.();

    const cleanup = () => {
      clearInterval(heartbeat);
      const set = this.channels.get(spaceId);
      if (set) {
        set.delete(res);
        if (set.size === 0) this.channels.delete(spaceId);
      }
    };

    res.on('close', cleanup);
    res.on('error', cleanup);
    return cleanup;
  }

  publishSpaceUpdate(spaceId: string, reason: string) {
    const listeners = this.channels.get(spaceId);
    if (!listeners || listeners.size === 0) return;

    const payload: RealtimeMessage = {
      type: 'space.updated',
      spaceId,
      reason,
      updatedAt: new Date().toISOString(),
    };
    const frame = `event: space.updated\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of Array.from(listeners)) {
      try {
        if (!res.writableEnded) res.write(frame);
      } catch {
        listeners.delete(res);
      }
    }
  }

  getStats(): { totalConnections: number; activeSpaces: number; connectionsBySpace: Record<string, number> } {
    let totalConnections = 0;
    const connectionsBySpace: Record<string, number> = {};
    for (const [spaceId, set] of this.channels.entries()) {
      const count = set.size;
      if (count > 0) {
        totalConnections += count;
        connectionsBySpace[spaceId] = count;
      }
    }
    return {
      totalConnections,
      activeSpaces: Object.keys(connectionsBySpace).length,
      connectionsBySpace,
    };
  }

  closeAll() {
    for (const set of this.channels.values()) {
      for (const res of set) {
        try {
          res.end();
        } catch {
          /* ignore */
        }
      }
    }
    this.channels.clear();
  }
}
