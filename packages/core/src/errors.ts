import { Data } from "effect"

export class NotFoundError extends Data.TaggedError("NotFoundError")<{
  readonly resource: string
  readonly id: string
}> {}

export class PermissionDeniedError extends Data.TaggedError("PermissionDeniedError")<{
  readonly reason: string
}> {}

export class ConfigurationError extends Data.TaggedError("ConfigurationError")<{
  readonly message: string
}> {}

export class ModelProviderError extends Data.TaggedError("ModelProviderError")<{
  readonly message: string
}> {}

export class SandboxError extends Data.TaggedError("SandboxError")<{
  readonly message: string
}> {}
