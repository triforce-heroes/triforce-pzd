import { BufferConsumer } from "@triforce-heroes/triforce-core/BufferConsumer";

export function extract(data: Buffer) {
  const consumer = new BufferConsumer(data);

  BufferConsumer.assert(consumer.readString(4), "PZDF", "Invalid PZDF file.");
  BufferConsumer.assert(
    consumer.readUnsignedInt32(),
    2,
    "Unsupported PZDF version.",
  );

  consumer.skipPadding(32);

  const infoCount = consumer.skip(4).readUnsignedInt32();

  consumer.skipPadding(16);

  const messages = new Map<string, string>();

  for (let infoIndex = 0; infoIndex < infoCount; infoIndex++) {
    const offset = consumer.byteOffset;

    const infoId = consumer.readUnsignedInt32();
    const infoMessageOffset = consumer.readUnsignedInt32();

    consumer.seek(offset + infoMessageOffset);
    messages.set(String(infoId), consumer.readNullTerminatedString());
    consumer.seek(offset + 32);
  }

  return messages;
}
