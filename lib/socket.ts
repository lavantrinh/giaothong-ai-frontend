import { io, Socket } from "socket.io-client";
import { useSyncExternalStore } from "react";

const connectionListeners = new Set<() => void>();
let connectionState: "connected" | "connecting" | "disconnected" = "connecting";
function publishConnection(state: typeof connectionState) {
  connectionState = state;
  connectionListeners.forEach((listener) => listener());
}

export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

class SocketClient {
  socket: Socket | null = null;

  connect() {
    if (!this.socket) {
      this.socket = io(BACKEND_URL, {
        transports: ["websocket"],
        autoConnect: true,
      });

      this.socket.on("connect", () => {
        publishConnection("connected");
        console.log("Đã kết nối thành công với Socket.io Server");
      });

      this.socket.on("disconnect", () => {
        publishConnection("disconnected");
        console.log("Mất kết nối Socket.io, đang thử kết nối lại...");
      });
      this.socket.on("connect_error", () => publishConnection("disconnected"));
      this.socket.io.on("reconnect_attempt", () =>
        publishConnection("connecting"),
      );
    }
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const socketClient = new SocketClient();

function subscribeConnection(listener: () => void) {
  connectionListeners.add(listener);
  socketClient.connect();
  return () => {
    connectionListeners.delete(listener);
  };
}
function connectionSnapshot() {
  return socketClient.socket?.connected
    ? ("connected" as const)
    : connectionState;
}
function serverConnectionSnapshot() {
  return "connecting" as const;
}
export function useConnectionStatus() {
  return useSyncExternalStore(
    subscribeConnection,
    connectionSnapshot,
    serverConnectionSnapshot,
  );
}
