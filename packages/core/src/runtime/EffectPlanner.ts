import { Context, Effect, Layer } from "effect"
import type { AgentProfile, CapabilityDescriptor, ExecutionPlan, HeadlessApp, InteractionRequest, PlanStep } from "../domain"
import { id } from "../shared/ids"

export class Planner extends Context.Tag("clayos/Planner")<
  Planner,
  {
    readonly plan: (input: {
      readonly request: InteractionRequest
      readonly app: HeadlessApp
      readonly agent: AgentProfile
      readonly capabilities: readonly CapabilityDescriptor[]
    }) => Effect.Effect<ExecutionPlan>
  }
>() {}

export const PlannerLive = Layer.succeed(Planner, {
  plan: ({ request, app, agent, capabilities }) =>
    Effect.sync(() => {
      const model = capabilities.find((capability) => capability.kind === "model" && capability.status === "ready") ?? capabilities.find((capability) => capability.kind === "model")
      const inspectTool = capabilities.find((capability) => capability.id === "tool.inspect-app")
      const listCapabilitiesTool = capabilities.find((capability) => capability.id === "tool.list-capabilities")
      const summarizeStateTool = capabilities.find((capability) => capability.id === "tool.summarize-state")
      const steps: PlanStep[] = [
        ...(inspectTool
          ? [
              {
                id: id("step"),
                title: `Inspect ${app.name}`,
                capabilityId: inspectTool.id,
                input: { appId: app.id }
              }
            ]
          : []),
        ...(listCapabilitiesTool
          ? [
              {
                id: id("step"),
                title: "List effective capabilities",
                capabilityId: listCapabilitiesTool.id,
                input: { capabilityIds: capabilities.map((capability) => capability.id) }
              }
            ]
          : []),
        ...(summarizeStateTool
          ? [
              {
                id: id("step"),
                title: "Summarize headless app state",
                capabilityId: summarizeStateTool.id,
                input: { stateKeys: Object.keys(app.state) }
              }
            ]
          : []),
        {
          id: id("step"),
          title: `Respond with ${model?.name ?? "model"}`,
          capabilityId: model?.id ?? agent.modelPolicy.preferredModel,
          input: { message: request.message }
        }
      ]
      return {
        id: id("plan"),
        objective: request.message,
        steps
      }
    })
})
