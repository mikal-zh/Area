import { ModuleRef } from "@nestjs/core";
import { IReaction } from "../interfaces";
import { Injectable, Logger, Type } from "@nestjs/common";
import * as path from "path";
import * as fs from "fs";

@Injectable()
export class ReactionLoader {
  private static readonly logger = new Logger(ReactionLoader.name);

  static async loadReactions(
    moduleRef: ModuleRef
  ): Promise<Record<string, IReaction>> {
    const reactions: Record<string, IReaction> = {};
    const reactionsDir = path.join(__dirname, "../reactions");

    this.logger.debug(`Loading reactions from directory: ${reactionsDir}`);

    if (!fs.existsSync(reactionsDir)) {
      this.logger.warn(`Reactions directory not found at: ${reactionsDir}`);
      return reactions;
    }

    const files = fs
      .readdirSync(reactionsDir)
      .filter((f) => f.endsWith(".reaction.ts") || f.endsWith(".reaction.js"));

    if (files.length === 0) {
      this.logger.warn("No reaction files found.");
      return reactions;
    }

    for (const file of files) {
      const modulePath = path.join(reactionsDir, file);
      this.logger.verbose(`Importing reaction module: ${file}`);

      try {
        const imported = require(modulePath);

        for (const [exportName, exported] of Object.entries(imported)) {
          if (typeof exported === "function") {
            let instance: any;

            try {
              instance = await moduleRef.create(exported as Type<any>);
              this.logger.verbose(
                `Created reaction via moduleRef: ${exportName}`
              );
            } catch (err) {
              instance = new (exported as any)();
              this.logger.verbose(`Created reaction manually: ${exportName}`);
            }

            if (instance.name && typeof instance.execute === "function") {
              reactions[instance.name] = instance;
              this.logger.log(`Registered reaction: ${instance.name}`);
            } else {
              this.logger.warn(
                `Skipped export "${exportName}" — missing name or execute()`
              );
            }
          } else {
            this.logger.debug(`Ignored non-class export: ${exportName}`);
          }
        }
      } catch (err) {
        this.logger.error(
          `Failed to import reaction module "${file}": ${err.message}`,
          err.stack
        );
      }
    }

    this.logger.log(`Loaded ${Object.keys(reactions).length} reactions total.`);
    return reactions;
  }
}
