import { Context, Effect, Layer } from "effect"
import type { HeadlessApp } from "../domain"
import { NotFoundError } from "../errors"
import type { ClayState } from "../state"

export class AppRegistry extends Context.Tag("clayos/AppRegistry")<
  AppRegistry,
  {
    readonly list: Effect.Effect<readonly HeadlessApp[]>
    readonly get: (appId: string) => Effect.Effect<HeadlessApp, NotFoundError>
    readonly create: (input: Omit<HeadlessApp, "version"> & { readonly version?: number }) => Effect.Effect<HeadlessApp>
    readonly update: (appId: string, patch: Partial<Omit<HeadlessApp, "id">>) => Effect.Effect<HeadlessApp, NotFoundError>
  }
>() {}

export const AppRegistryLive = (state: ClayState) =>
  Layer.succeed(AppRegistry, {
    list: Effect.sync(() => [...state.apps.values()]),
    get: (appId) =>
      Effect.sync(() => state.apps.get(appId)).pipe(
        Effect.flatMap((app) => (app ? Effect.succeed(app) : Effect.fail(new NotFoundError({ resource: "app", id: appId }))))
      ),
    create: (input) =>
      Effect.sync(() => {
        const app: HeadlessApp = {
          ...input,
          version: input.version ?? 1
        }
        state.apps.set(app.id, app)
        state.storage?.saveApp(app)
        return app
      }),
    update: (appId, patch) =>
      Effect.sync(() => state.apps.get(appId)).pipe(
        Effect.flatMap((app) => {
          if (!app) return Effect.fail(new NotFoundError({ resource: "app", id: appId }))
          const updated: HeadlessApp = {
            ...app,
            ...patch,
            id: app.id,
            version: patch.version ?? app.version + 1
          }
          state.apps.set(appId, updated)
          state.storage?.saveApp(updated)
          return Effect.succeed(updated)
        })
      )
  })
