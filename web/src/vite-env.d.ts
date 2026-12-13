/// <reference types="vite/client" />

declare module "virtual:tour" {
  const tour: import("./content/types").Tour;
  export default tour;
}
