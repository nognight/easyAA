/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auditLogs from "../auditLogs.js";
import type * as auth from "../auth.js";
import type * as bills from "../bills.js";
import type * as crons from "../crons.js";
import type * as groups from "../groups.js";
import type * as http from "../http.js";
import type * as lib_aa from "../lib/aa.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_audit from "../lib/audit.js";
import type * as lib_bills from "../lib/bills.js";
import type * as lib_codes from "../lib/codes.js";
import type * as lib_retention from "../lib/retention.js";
import type * as lib_settlements from "../lib/settlements.js";
import type * as lib_validators from "../lib/validators.js";
import type * as members from "../members.js";
import type * as settlements from "../settlements.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auditLogs: typeof auditLogs;
  auth: typeof auth;
  bills: typeof bills;
  crons: typeof crons;
  groups: typeof groups;
  http: typeof http;
  "lib/aa": typeof lib_aa;
  "lib/access": typeof lib_access;
  "lib/audit": typeof lib_audit;
  "lib/bills": typeof lib_bills;
  "lib/codes": typeof lib_codes;
  "lib/retention": typeof lib_retention;
  "lib/settlements": typeof lib_settlements;
  "lib/validators": typeof lib_validators;
  members: typeof members;
  settlements: typeof settlements;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
