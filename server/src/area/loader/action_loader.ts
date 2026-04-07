import { ModuleRef } from "@nestjs/core";
import { IAction } from "../interfaces";
import { Injectable, Logger, Type } from "@nestjs/common";
import * as path from "path";
import * as fs from "fs";

@Injectable()
export class ActionLoader {
  private static readonly logger = new Logger(ActionLoader.name);

  static async loadActions(
    moduleRef: ModuleRef
  ): Promise<Record<string, IAction>> {
    const actions: Record<string, IAction> = {};
    const actionsDir = path.join(__dirname, "../actions");

    this.logger.debug(`Loading actions from directory: ${actionsDir}`);

    if (!fs.existsSync(actionsDir)) {
      this.logger.warn(`Actions directory not found at: ${actionsDir}`);
      return actions;
    }

    const files = fs
      .readdirSync(actionsDir)
      .filter((f) => f.endsWith(".action.ts") || f.endsWith(".action.js"));

    if (files.length === 0) {
      this.logger.warn("No action files found.");
      return actions;
    }

    for (const file of files) {
      const modulePath = path.join(actionsDir, file);
      this.logger.verbose(`Importing action module: ${file}`);

      try {
        const imported = require(modulePath);

        for (const [exportName, exported] of Object.entries(imported)) {
          if (typeof exported === "function") {
            let instance: any;
            try {
              instance = await moduleRef.create(exported as Type<any>);
              this.logger.verbose(`Created action via moduleRef: ${exportName}`);
            } catch (err) {
              instance = new (exported as any)();
              this.logger.verbose(`Created action manually: ${exportName}`);
            }

            if (instance.name && typeof instance.check === "function") {
              actions[instance.name] = instance;
              this.logger.log(`Registered action: ${instance.name}`);
            } else {
              this.logger.warn(
                `Skipped export "${exportName}" — missing name or check()`
              );
            }
          } else {
            this.logger.debug(`Ignored non-class export: ${exportName}`);
          }
        }
      } catch (err) {
        this.logger.error(
          `Failed to import action module "${file}": ${err.message}`,
          err.stack
        );
      }
    }

    this.logger.log(`Loaded ${Object.keys(actions).length} actions total.`);
    return actions;
  }
}
