import { BufferBuilder } from "@triforce-heroes/triforce-core/BufferBuilder";
import { BufferConsumer } from "@triforce-heroes/triforce-core/BufferConsumer";

function writeMessageOffset(
  sourceConsumer: BufferConsumer,
  messages: Map<string, number>,
  messageBuilder: BufferBuilder,
  infoCurrentOffset: number,
  offset: number,
  messageOffset: number,
  replacement?: string,
) {
  const message =
    replacement ??
    sourceConsumer.seek(infoCurrentOffset + offset).readNullTerminatedString();

  if (!messages.has(message)) {
    messages.set(message, messageBuilder.length);
    messageBuilder.writeNullTerminatedString(message);
  }

  return messageOffset + messages.get(message)! - infoCurrentOffset;
}

export function rebuild(source: Buffer, replacements: Map<string, string>) {
  const builder = new BufferBuilder();

  const sourceConsumer = new BufferConsumer(source);
  const sourceHeader = sourceConsumer.read(32);

  const infoOffset = sourceConsumer.readUnsignedInt32();
  const infoCount = sourceConsumer.readUnsignedInt32();
  const infos = new Set<BufferBuilder>([]);

  const messages = new Map<string, number>();
  const messageBuilder = new BufferBuilder();
  let messageOffset = 48 + 32 * infoCount;

  sourceConsumer.seek(infoOffset);

  for (let infoIndex = 0; infoIndex < infoCount; infoIndex++) {
    const infoBuilder = new BufferBuilder();
    const infoCurrentOffset = sourceConsumer.byteOffset;

    const messageId = sourceConsumer.readUnsignedInt32();
    const messageDataOffset = sourceConsumer.readUnsignedInt32();
    const messageDataParameter1 = sourceConsumer.readUnsignedInt32();
    const messageDataParameter2 = sourceConsumer.readUnsignedInt32();
    const messageAudioOffset = sourceConsumer.readUnsignedInt32();
    const messageAudioParameter = sourceConsumer.readUnsignedInt32();
    const messageStringOffset = sourceConsumer.readUnsignedInt32();
    const messageStringParameter = sourceConsumer.readUnsignedInt32();

    infoBuilder.writeUnsignedInt32(messageId);

    // eslint-disable-next-line @typescript-eslint/no-loop-func
    infoBuilder.writeUnsignedInt32(() =>
      writeMessageOffset(
        sourceConsumer,
        messages,
        messageBuilder,
        infoCurrentOffset,
        messageDataOffset,
        messageOffset,
        replacements.get(String(messageId)),
      ),
    );
    infoBuilder.writeUnsignedInt32(messageDataParameter1);
    infoBuilder.writeUnsignedInt32(messageDataParameter2);

    // eslint-disable-next-line @typescript-eslint/no-loop-func
    infoBuilder.writeUnsignedInt32(() =>
      writeMessageOffset(
        sourceConsumer,
        messages,
        messageBuilder,
        infoCurrentOffset,
        messageAudioOffset,
        messageOffset,
      ),
    );
    infoBuilder.writeUnsignedInt32(messageAudioParameter);

    // eslint-disable-next-line @typescript-eslint/no-loop-func
    infoBuilder.writeUnsignedInt32(() =>
      writeMessageOffset(
        sourceConsumer,
        messages,
        messageBuilder,
        infoCurrentOffset,
        messageStringOffset,
        messageOffset,
      ),
    );
    infoBuilder.writeUnsignedInt32(messageStringParameter);

    infos.add(infoBuilder);

    sourceConsumer.seek(infoCurrentOffset + 32);
  }

  const serializeRootOffset = sourceConsumer.byteOffset;
  const serializeOffset = sourceConsumer.readUnsignedInt32();
  const serializeCount = sourceConsumer.readUnsignedInt32();
  const serializes = new Set<BufferBuilder>([]);

  messageOffset += 32 + serializeCount * 8;

  sourceConsumer.seek(serializeRootOffset + serializeOffset);

  for (
    let serializeIndex = 0;
    serializeIndex < serializeCount;
    serializeIndex++
  ) {
    const serializeBuilder = new BufferBuilder();
    const serializeCurrentOffset = sourceConsumer.byteOffset;

    const serializeMessageOffset = sourceConsumer.readUnsignedInt32();
    const serializeMessageParameter = sourceConsumer.readUnsignedInt32();

    serializeBuilder.writeUnsignedInt32(() =>
      writeMessageOffset(
        sourceConsumer,
        messages,
        messageBuilder,
        serializeCurrentOffset,
        serializeMessageOffset,
        messageOffset,
      ),
    );
    serializeBuilder.writeUnsignedInt32(serializeMessageParameter);

    serializes.add(serializeBuilder);
  }

  builder.push(sourceHeader);
  builder.writeUnsignedInt32(infoOffset);
  builder.writeUnsignedInt32(infoCount);
  builder.write(8);

  for (const info of infos) {
    builder.push(info.build());
  }

  const serializeWriteOffset = builder.length;

  builder.writeUnsignedInt32(serializeOffset);
  builder.writeUnsignedInt32(serializeCount);
  builder.write(24);

  for (const serialize of serializes) {
    builder.push(serialize.build());
  }

  builder.push(messageBuilder.build());
  builder.pad(4);

  const suffixOffset = builder.length;

  builder.writeString("BVLD");
  builder.writeUnsignedInt32(1);
  builder.writeInt32(serializeWriteOffset - suffixOffset);
  builder.writeUnsignedInt32(0);

  return builder.build();
}
