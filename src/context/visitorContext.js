import { createContext, useContext } from "react";

export const VisitorContext = createContext(null);

/** The visitor's church, location, saved visit, and the tools that use them. */
export const useVisitor = () => useContext(VisitorContext);
