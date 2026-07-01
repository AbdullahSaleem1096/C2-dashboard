import type { Socket } from "net";

const MAX_MESSAGE_SIZE = 10 * 1024 * 1024;

function readAll(socket: Socket, length: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let received = 0;

    const onData = (chunk: Buffer) => {
      chunks.push(chunk);
      received += chunk.length;

      if (received >= length) {
        cleanup();
        const buffer = Buffer.concat(chunks);
        const result = buffer.subarray(0, length);
        const leftover = buffer.subarray(length);
        if (leftover.length > 0) {
          socket.unshift(leftover);
        }
        resolve(result);
      }
    };

    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };

    const onClose = () => {
      cleanup();
      reject(new Error("Socket closed while reading"));
    };

    const cleanup = () => {
      socket.off("data", onData);
      socket.off("error", onError);
      socket.off("close", onClose);
    };

    socket.on("data", onData);
    socket.on("error", onError);
    socket.on("close", onClose);

    if (socket.readableLength > 0) {
      const available = Math.min(socket.readableLength, length);
      const chunk = socket.read(available);
      if (chunk) {
        onData(chunk);
      }
    }
  });
}

function writeAll(socket: Socket, buffer: Buffer): Promise<void> {
  return new Promise((resolve, reject) => {
    if (socket.destroyed) {
      reject(new Error("Socket is destroyed"));
      return;
    }

    socket.write(buffer, (error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

export async function sendMessage(
  socket: Socket,
  data: string | Buffer,
): Promise<void> {
  const payload =
    typeof data === "string" ? Buffer.from(data, "utf8") : data;
  const header = Buffer.alloc(4);
  header.writeInt32LE(payload.length, 0);
  await writeAll(socket, header);
  await writeAll(socket, payload);
}

export async function receiveMessage(socket: Socket): Promise<Buffer> {
  const header = await readAll(socket, 4);
  const length = header.readInt32LE(0);

  if (length <= 0 || length > MAX_MESSAGE_SIZE) {
    throw new Error(`Invalid message length: ${length}`);
  }

  return readAll(socket, length);
}

export function isBmpData(data: Buffer): boolean {
  return data.length >= 2 && data[0] === 0x42 && data[1] === 0x4d;
}

export function bufferToText(data: Buffer): string {
  return data.toString("utf8");
}
