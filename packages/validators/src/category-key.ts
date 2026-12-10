const customCategoryKeyPattern = /^custom-[0-9a-f]{8}$/;

export const isCustomCategoryKey = (key: string) =>
  customCategoryKeyPattern.test(key);
