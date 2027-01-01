/// <reference types="expo/types" />

declare module '*.css';

// Metro turns a required picture into a number. Without this, require() gives `any`.
declare namespace NodeJS {
  interface Require {
    (id: `${string}.png` | `${string}.jpg`): number;
  }
}
