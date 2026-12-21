const sellerFilter = "p_6:AN1VRQENFRJN5";

const marketplaceAllowId = 200;
const marketplaceRemoveFilterId = 201;
let marketplaceRuleUpdate = Promise.resolve();

function amazonSearchParams(url) {
  const parsed = URL.canParse(url) ? new URL(url) : null;
  if(parsed?.hostname === "www.amazon.co.jp" && parsed.pathname === "/s"){
    return parsed.searchParams;
  }
  return null;
}


function enableActionButton(tabId){
  chrome.action.enable(tabId);
}
function disableActionButton(tabId){
  chrome.action.disable(tabId);
}

function setEnableIcon(tabId){
  chrome.action.setIcon({
    path: "icon/JustAmazon32.png",
    tabId: tabId,
  });
  chrome.action.setTitle({
    tabId: tabId,
    title: "検索結果にAmazon.co.jp以外も含めるよう変更する"
  });
}
function setDisableIcon(tabId){
  chrome.action.setIcon({
    path: "icon/AnyCustomer32.png",
    tabId: tabId,
  });
  chrome.action.setTitle({
    tabId: tabId,
    title: "検索結果をAmazon.co.jpで販売されているものだけに変更する"
  });
}
function setHaulIcon(tabId){
  // Amazon Haul では動作しないことが分かるように、業者アイコン(灰色・無効)にします。
  chrome.action.setIcon({
    path: "icon/AnyCustomer32.png",
    tabId: tabId,
  });
  chrome.action.setTitle({
    tabId: tabId,
    title: "Amazon Haul の検索結果ではこの拡張は動作しません"
  });
}

async function marketplaceTabs() {
  const [rule] = await chrome.declarativeNetRequest.getSessionRules({
    ruleIds: [marketplaceAllowId],
  });
  return rule?.condition.tabIds ?? [];
}

function setMarketplaceTab(tabId, showMarketplace) {
  // 追加・削除が重なっても、直前の更新が確定したタブ一覧から変更します。
  const update = marketplaceRuleUpdate.then(async () => {
    const tabIds = new Set(await marketplaceTabs());
    if(tabIds.has(tabId) === showMarketplace){
      return;
    }
    if(showMarketplace){
      tabIds.add(tabId);
    } else {
      tabIds.delete(tabId);
    }
    const condition = {
      tabIds: [...tabIds],
      resourceTypes: ["main_frame"],
    };
    await chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [marketplaceAllowId, marketplaceRemoveFilterId],
      addRules: tabIds.size ? [
        {
          id: marketplaceAllowId,
          priority: 2,
          condition: {
            ...condition,
            regexFilter: "^https?://www\\.amazon\\.co\\.jp/s\\?([^#]*&)?k=",
          },
          action: {type: "allow"},
        },
        {
          id: marketplaceRemoveFilterId,
          priority: 3,
          condition: {
            ...condition,
            regexFilter: "^https?://www\\.amazon\\.co\\.jp/s\\?([^#]*&)?rh=p_6%3AAN1VRQENFRJN5(&|$)",
          },
          action: {
            type: "redirect",
            redirect: {transform: {queryTransform: {removeParams: ["rh"]}}},
          },
        },
      ] : [],
    });
  });
  marketplaceRuleUpdate = update.catch(() => {});
  return update;
}


async function toggleJustAmazon(tab) {
  const params = amazonSearchParams(tab.url);
  if(!params?.has("k") || params.getAll("i").includes("bazaar")){
    return;
  }
  await setMarketplaceTab(tab.id, params.get("rh") === sellerFilter);
  await chrome.tabs.reload(tab.id);
}

async function updateAppIconStatus(tabId) {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if(!tab){
    return;
  }
  const params = amazonSearchParams(tab.url);
  if(params?.getAll("i").includes("bazaar")){
    setHaulIcon(tabId);
    disableActionButton(tabId);
  } else if(params?.has("k")){
    if((await marketplaceTabs()).includes(tabId)){
      setDisableIcon(tabId);
    } else {
      setEnableIcon(tabId);
    }
    enableActionButton(tabId);
  } else {
    disableActionButton(tabId);
  }
}

chrome.action.onClicked.addListener((tab) => {
  toggleJustAmazon(tab).catch(console.error);
});
chrome.tabs.onActivated.addListener(({tabId}) => {
  updateAppIconStatus(tabId).catch(console.error);
});
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if(changeInfo.url || changeInfo.status === "complete"){
    updateAppIconStatus(tabId).catch(console.error);
  }
});
chrome.tabs.onRemoved.addListener((tabId) => {
  setMarketplaceTab(tabId, false).catch(console.error);
});
