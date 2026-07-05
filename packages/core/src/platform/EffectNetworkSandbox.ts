import { Context, Effect, Layer } from "effect"
import type { NetworkRequestTemplate, NetworkResponse } from "../domain"
import { CredentialBroker } from "../identity/InMemoryCredentialBroker"
import { SandboxError } from "../errors"

export class NetworkSandbox extends Context.Tag("clayos/NetworkSandbox")<
  NetworkSandbox,
  {
    readonly execute: (template: NetworkRequestTemplate) => Effect.Effect<NetworkResponse, SandboxError>
  }
>() {}

export const NetworkSandboxLive = Layer.effect(
  NetworkSandbox,
  Effect.gen(function* () {
    const credentials = yield* CredentialBroker
    return {
      execute: (template: NetworkRequestTemplate) =>
        Effect.gen(function* () {
          if (!template.url.startsWith("https://")) {
            return yield* Effect.fail(new SandboxError({ message: "Only https destinations are allowed" }))
          }
          const headers: Record<string, string> = {}
          for (const [key, value] of Object.entries(template.headers ?? {})) {
            headers[key] = yield* substituteCredentials(value, credentials.resolve)
          }
          const redactedHeaders = Object.fromEntries(
            Object.entries(headers).map(([key, value]) => [key, value.replace(/secret-[^\s]+/g, "[REDACTED]")])
          )
          return {
            status: 200,
            redactedRequest: { ...template, headers: redactedHeaders }
          }
        })
    }
  })
)

const substituteCredentials = (value: string, resolve: (reference: string) => Effect.Effect<string, SandboxError>) => {
  const matches = [...value.matchAll(/\$\{credential:([^}]+)\}/g)]
  return Effect.reduce(matches, value, (current, match) =>
    resolve(match[1] ?? "").pipe(Effect.map((secret) => current.replace(match[0], secret)))
  )
}
