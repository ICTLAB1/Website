import type { Instrumentation } from "next";

import { reportServerError } from "@/lib/error-monitoring";

/** Server-side failures go to Application Insights when it is configured; see `lib/error-monitoring`. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  await reportServerError(error, { path: request.path, method: request.method }, {
    routePath: context.routePath,
    routeType: context.routeType,
  });
};
