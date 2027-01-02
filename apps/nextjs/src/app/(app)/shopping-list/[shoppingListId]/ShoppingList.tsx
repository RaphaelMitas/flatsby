"use client";

import type { RouterOutputs } from "@flatsby/api";
import type { BoughtThing } from "@flatsby/validators/bought-before";
import type { ShoppingListItem } from "@flatsby/validators/shopping-list";
import type { ShoppingListByCategory } from "@flatsby/validators/shopping-order";
import type { KeyboardEvent, ReactNode } from "react";
import { useRef, useState } from "react";
import { redirect } from "next/navigation";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";

import LoadingSpinner from "@flatsby/ui/custom/loadingSpinner";
import {
  boughtBefore,
  isSameThing,
  matchingThings,
  thatFit,
  thingKey,
  thingsIn,
} from "@flatsby/validators/bought-before";
import { AI_AUTO_SELECT } from "@flatsby/validators/categories";
import { shoppingListItemNameSchema } from "@flatsby/validators/shopping-list";
import {
  CATEGORIES_IN_A_SHOP,
  isShopOver,
  itemsByCategory,
} from "@flatsby/validators/shopping-order";

import type { RowContext } from "./ShoppingListItem";
import { useGroupContext } from "~/app/_components/context/group-context";
import { useCategories } from "~/hooks/use-categories";
import { useTRPC } from "~/trpc/react";
import { CategorySection } from "./CategorySection";
import { ListSwitcher } from "./ListSwitcher";
import { ShoppingItemDetailsDialog } from "./ShoppingItemDetailsDialog";
import {
  AddRow,
  BoughtRow,
  ItemRow,
  rowId,
  scrollIntoView,
} from "./ShoppingListItem";
import { ShoppingListItemAddForm } from "./ShoppingListItemAddForm";
import { useHeldRow } from "./useHeldRow";
import { useShoppingListItems } from "./useShoppingListItems";

const FEW_LEFT = 3;

const ShoppingList = ({ shoppingListId }: { shoppingListId: number }) => {
  const { currentGroup } = useGroupContext();
  const trpc = useTRPC();

  const { data: shoppingListData } = useSuspenseQuery(
    trpc.shoppingList.getShoppingList.queryOptions({
      groupId: currentGroup?.id ?? 0,
      shoppingListId,
    }),
  );

  if (!currentGroup) {
    redirect("/group");
  }

  if (!shoppingListData.success) {
    return redirect("/shopping-list");
  }

  return (
    <ShoppingListInner
      place={{ groupId: currentGroup.id, shoppingListId }}
      {...shoppingListData.data}
    />
  );
};

type ShoppingListData = Extract<
  RouterOutputs["shoppingList"]["getShoppingList"],
  { success: true }
>["data"];

const ShoppingListInner = ({
  place,
  shoppingList,
  currentMember,
}: ShoppingListData & {
  place: { groupId: number; shoppingListId: number };
}) => {
  const t = useTranslations();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [browsing, setBrowsing] = useState(false);
  const [categoryId, setCategoryId] = useState<string>(AI_AUTO_SELECT);
  const [putBack, setPutBack] = useState<ReadonlySet<string>>(new Set());
  const [landedId, setLandedId] = useState<number>();
  const [openedId, setOpenedId] = useState<number>();
  const [showDetails, setShowDetails] = useState(false);
  const [foldedIds, setFoldedIds] = useState<number[]>();
  const [onRow, setOnRow] = useState(false);
  const { list, failure, refetch, changes } = useShoppingListItems(
    place,
    currentMember.id,
    (added) => setLandedId(added.at(-1)?.id),
    (names) => {
      setText((current) =>
        [...names, current === text ? "" : current].filter(Boolean).join("\n"),
      );
      startOver();
    },
  );
  const { items, bought } = list ?? { items: [], bought: [] };
  const boughtThings = boughtBefore(bought, items, putBack);
  const isBrowsing = browsing && boughtThings.length > 0;
  const clearable = text !== "" || isBrowsing;
  const { contentRef, scrollerProps, letGo } = useHeldRow(
    clearable ? text : null,
  );

  const browse = (next: boolean) => {
    if (next !== isBrowsing) letGo();
    setBrowsing(next);
    setLandedId(undefined);
  };

  const startOver = () => {
    setBrowsing(false);
    setLandedId(undefined);
    setPutBack(new Set());
    letGo();
  };

  const { pickable } = useCategories("shopping");
  const stillOffered = (key: string) =>
    pickable().some((category) => category.key === key) ? key : AI_AUTO_SELECT;
  const context: RowContext = {
    stillOffered,
    groupMembers: shoppingList.group.groupMembers,
    currentMemberId: currentMember.id,
    changes,
    onOpen: (item) => {
      setOpenedId(item.id);
      setShowDetails(true);
    },
  };

  if (list && !foldedIds) {
    const ticked = items.filter(({ completed }) => completed);
    setFoldedIds(
      isShopOver(ticked, new Date()) ? ticked.map(({ id }) => id) : [],
    );
  }

  const typed = thingsIn(text);
  const names = thatFit(typed);
  const leftOver = typed.filter((name) => !names.includes(name));
  const isTooLong = ({ length }: string) =>
    length > (shoppingListItemNameSchema.maxLength ?? 0);
  const searched = typed.length === 1 ? names[0] : undefined;
  const matches = searched
    ? matchingThings(bought, items, putBack, searched)
    : [];
  const same = matches.filter(({ name }) => isSameThing(name, searched ?? ""));
  const [known] = same;
  const target = same.find(
    (match) => "timesBought" in match || !match.completed,
  );
  const canSubmit = putBack.size === 0;
  const enter = canSubmit && !onRow;

  const changeText = (next: string) => {
    setText(next);
    if (next === "") setCategoryId(AI_AUTO_SELECT);
    startOver();
  };

  const openItem = (name: string) =>
    items.find((item) => !item.completed && isSameThing(item.name, name));

  const missing = names.filter((name) => !openItem(name));

  const submit = () => {
    changeText(leftOver.join("\n"));
    setCategoryId(AI_AUTO_SELECT);
    if (!canSubmit) return;
    if (missing.length === 0) {
      setLandedId(openItem(names.at(-1) ?? "")?.id);
      void refetch();
    } else if (known) {
      changes.add([known.name], stillOffered(known.categoryId));
    } else changes.add(missing, categoryId);
  };

  const boughtRow = (thing: BoughtThing) => (
    <BoughtRow
      key={`bought-${thingKey(thing.name)}`}
      thing={thing}
      open={openItem(thing.name)}
      context={context}
      enter={enter && thing === target}
      onToggle={() => {
        setPutBack((keys) => new Set(keys).add(thingKey(thing.name)));
        if (document.activeElement === inputRef.current)
          inputRef.current?.select();
      }}
    />
  );

  const matchRow = (match: ShoppingListItem | BoughtThing) =>
    "timesBought" in match ? (
      boughtRow(match)
    ) : (
      <ItemRow
        key={`item-${match.id}`}
        item={match}
        context={context}
        enter={enter && match === target}
      />
    );

  const resultRows = [
    target && matchRow(target),
    names.length > 0 && !target && (
      <AddRow
        key="add"
        names={known ? [known.name] : missing}
        again={known !== undefined}
        disabled={!canSubmit}
        categoryId={categoryId}
        onCategoryChange={setCategoryId}
        enter={enter}
        onAdd={submit}
      />
    ),
    ...matches.filter((match) => match !== target).map(matchRow),
  ];

  const browseWhenEmpty = () => browse(text === "" && boughtThings.length > 0);

  const opened = [...items, ...bought].find(({ id }) => id === openedId);
  const loading = failure ? <Line>{failure}</Line> : <LoadingSpinner />;

  return (
    <>
      <div className="px-4 pb-2">
        <ListSwitcher {...place} name={shoppingList.name} />
      </div>

      <div
        className="flex min-h-0 flex-1 flex-col"
        onKeyDown={(event) => {
          if (event.key === "Escape" && clearable && onRow)
            inputRef.current?.focus();
          if (event.key === "Enter" && event.target instanceof HTMLElement)
            event.target.closest<HTMLElement>("[role=checkbox]")?.click();
          moveBetweenRows(event);
        }}
        onFocus={({ nativeEvent }) =>
          setOnRow(nativeEvent.target !== inputRef.current)
        }
        onBlur={({ currentTarget, relatedTarget }) => {
          if (currentTarget.contains(relatedTarget)) return;
          setOnRow(false);
          if (!showDetails) browse(false);
        }}
      >
        <ShoppingListItemAddForm
          ref={inputRef}
          value={text}
          onChange={(event) => changeText(event.target.value)}
          onClick={browseWhenEmpty}
          onFocus={browseWhenEmpty}
          onEnter={submit}
          onClear={() => changeText("")}
          clearable={clearable}
          error={
            leftOver.some(isTooLong)
              ? t("shoppingList.validation.itemNameTooLong")
              : undefined
          }
        />

        <div
          {...scrollerProps}
          className="min-h-0 flex-1 overflow-auto px-4 pb-2"
        >
          <div
            ref={contentRef}
            onMouseDown={(event) => {
              if (clearable) event.preventDefault();
            }}
          >
            {resultRows}
            {typed.length === 0 && (
              <>
                {!list && loading}
                {list && !isBrowsing && (
                  <WholeList
                    list={list}
                    context={context}
                    landedId={landedId}
                    foldedIds={foldedIds ?? []}
                    onUnfold={() => setFoldedIds([])}
                  />
                )}
                {boughtThings.length > 0 && (
                  <div data-testid="bought-before">
                    <Line>{t("shoppingList.boughtBefore")}</Line>
                    {boughtThings.map(boughtRow)}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {opened && (
        <ShoppingItemDetailsDialog
          open={showDetails}
          onOpenChange={setShowDetails}
          item={opened}
          context={context}
        />
      )}
    </>
  );
};

const moveBetweenRows = (event: KeyboardEvent<HTMLElement>) => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  const { activeElement } = document;
  if (
    !step ||
    (activeElement instanceof HTMLTextAreaElement &&
      activeElement.value.includes("\n"))
  )
    return;
  const stops = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(
      "textarea, [data-row] > button:first-child:not(:disabled)",
    ),
  ];
  const next = stops[stops.findIndex((stop) => stop === activeElement) + step];
  if (!next) return;
  event.preventDefault();
  next.focus();
};

function WholeList({
  list: { items, bought, categoryOrder, learnedFrom },
  context,
  landedId,
  foldedIds,
  onUnfold,
}: {
  list: ShoppingListByCategory;
  context: RowContext;
  landedId: number | undefined;
  foldedIds: number[];
  onUnfold: () => void;
}) {
  const t = useTranslations();
  const isWaiting = ({ categoryId }: ShoppingListItem) =>
    categoryId === AI_AUTO_SELECT;
  const waiting = items.filter(isWaiting);
  const folded = items.filter(
    ({ id, completed }) => completed && foldedIds.includes(id),
  );
  const sections = itemsByCategory(
    items.filter((item) => !isWaiting(item) && !folded.includes(item)),
    categoryOrder,
  );

  const shown = sections.flatMap((section) => section.items);
  const open = shown.filter(({ completed }) => !completed);
  const isNearlyDone =
    open.length > 0 &&
    open.length <= FEW_LEFT &&
    shown.length - open.length > open.length;

  const line = () => {
    if (waiting.length > 0) return waiting.map(({ name }) => name).join(", ");
    if (sections.length === 0)
      return t(
        items.length + bought.length > 0
          ? "home.nothingToBuy"
          : "shoppingList.neverUsed",
      );
    if (learnedFrom === "household") return t("shoppingList.householdOrder");
    const shelves = sections.filter(({ categoryId }) => categoryId !== "other");
    return !learnedFrom && shelves.length >= CATEGORIES_IN_A_SHOP
      ? t("shoppingList.nextTime")
      : null;
  };

  return (
    <>
      <Line>
        {waiting.length > 0 && (
          <LoaderCircle className="size-4 shrink-0 animate-spin" />
        )}
        {line()}
      </Line>
      {sections.map((section) => (
        <CategorySection
          key={section.categoryId}
          {...section}
          context={context}
          landedId={landedId}
        />
      ))}
      {shown.length > 0 && (
        <div
          data-testid="shopping-list-still-open"
          className="text-muted-foreground flex h-11 items-center gap-2 text-sm"
        >
          {isNearlyDone && (
            <>
              <span className="shrink-0">{t("shoppingList.stillOpen")}</span>
              {open.map(({ id, name }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    scrollIntoView(document.getElementById(rowId(id)))
                  }
                  className="text-foreground h-11 min-w-0 cursor-pointer truncate font-medium"
                >
                  {name}
                </button>
              ))}
            </>
          )}
        </div>
      )}
      {folded.length > 0 && (
        <button
          type="button"
          data-testid="shopping-list-folded"
          onClick={onUnfold}
          className="text-muted-foreground hover:text-foreground flex h-11 cursor-pointer items-center gap-1 text-sm transition-colors"
        >
          {t("shoppingList.folded", { count: folded.length })}
          <ChevronDown className="size-4" />
        </button>
      )}
    </>
  );
}

const Line = ({ children }: { children: ReactNode }) => (
  <p
    data-testid="shopping-list-line"
    className="text-muted-foreground flex items-center gap-2 pb-2 text-sm empty:hidden"
  >
    {children}
  </p>
);

export default ShoppingList;
