export type CompanyId = "astera" | "chevron";

export const COMPANIES: Record<CompanyId, { label: string; basePath: string }> = {
  astera: { label: "Astera Labs", basePath: "/astera-delivery" },
  chevron: { label: "Chevron Campus", basePath: "/chevron-delivery" },
};

export const COMPANY_IDS = Object.keys(COMPANIES) as CompanyId[];

export function isValidCompany(id: string | null | undefined): id is CompanyId {
  return id === "astera" || id === "chevron";
}

export function getCompanyOrDefault(id: string | null | undefined): CompanyId {
  return isValidCompany(id) ? id : "astera";
}
