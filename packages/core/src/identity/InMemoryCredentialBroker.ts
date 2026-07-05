import { Context, Effect, Layer } from "effect"
import { SandboxError } from "../errors"
import type { ClayState } from "../state"

export class CredentialBroker extends Context.Tag("clayos/CredentialBroker")<
  CredentialBroker,
  {
    readonly resolve: (reference: string) => Effect.Effect<string, SandboxError>
  }
>() {}

export const CredentialBrokerLive = (state: ClayState) =>
  Layer.succeed(CredentialBroker, {
    resolve: (reference) =>
      Effect.sync(() => state.secrets.get(reference)).pipe(
        Effect.flatMap((value) =>
          value ? Effect.succeed(value) : Effect.fail(new SandboxError({ message: `Missing credential reference: ${reference}` }))
        )
      )
  })
