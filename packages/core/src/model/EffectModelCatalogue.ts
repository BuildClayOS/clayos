import { createAzure } from "@ai-sdk/azure"
import { generateText } from "ai"
import { Context, Effect, Layer } from "effect"
import type { AgentProfile, CapabilityDescriptor, HeadlessApp } from "../domain"
import { ConfigurationError, ModelProviderError } from "../errors"

export class ModelCatalogue extends Context.Tag("clayos/ModelCatalogue")<
  ModelCatalogue,
  {
    readonly generate: (input: {
      readonly prompt: string
      readonly app: HeadlessApp
      readonly agent: AgentProfile
      readonly capabilities: readonly CapabilityDescriptor[]
    }) => Effect.Effect<string, ConfigurationError | ModelProviderError>
  }
>() {}

export const ModelCatalogueLive = Layer.succeed(ModelCatalogue, {
  generate: ({ prompt, app, capabilities }) => {
    const azureCapability = capabilities.find((capability) => capability.id === "model.azure-openai" && capability.status === "ready")
    if (!azureCapability) {
      if (Array.isArray(app.state.tasks) && /\b(add|create|order|todo|task)\b/i.test(prompt)) {
        const title = prompt.split("\n")[0]?.trim() || "New task"
        return Effect.succeed(
          JSON.stringify({
            tasks: [
              ...(app.state.tasks as unknown[]),
              {
                id: `TASK-${(app.state.tasks as unknown[]).length + 1}`,
                title: title.charAt(0).toUpperCase() + title.slice(1),
                status: "todo",
                description: "",
                createTime: new Date().toISOString(),
                dueDate: null
              }
            ]
          })
        )
      }
      return Effect.succeed(
        `Mock response: ${app.name} has ${Object.keys(app.state).length} state key(s). Request understood: "${prompt}".`
      )
    }

    return Effect.tryPromise({
      try: async () => {
        const model = process.env.AZURE_OPENAI_MODEL
        const apiKey = process.env.AZURE_OPENAI_API_KEY
        const resourceName = process.env.AZURE_OPENAI_RESOURCE_NAME
        if (!resourceName || !apiKey || !model) {
          throw new ConfigurationError({ message: "Azure OpenAI resource name, API key, and model are required" })
        }
        const azure = createAzure({
          apiKey,
          resourceName,
          apiVersion: "v1"
        })
        const result = await generateText({
          model: azure(model),
          system: "You are ClayOS, an operating system for intelligent headless applications. Be concise and operational.",
          prompt: `App: ${app.name}\nState: ${JSON.stringify(app.state)}\nUser request: ${prompt}`
        })
        return result.text
      },
      catch: (error) =>
        error instanceof ConfigurationError
          ? error
          : new ModelProviderError({ message: error instanceof Error ? error.message : "Unknown model provider error" })
    })
  }
})
