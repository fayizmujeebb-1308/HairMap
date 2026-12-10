package com.hairmap.app2;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.annotation.NonNull;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@CapacitorPlugin(name = "HairMapBilling")
public class HairMapBillingPlugin extends Plugin implements PurchasesUpdatedListener {
    private static final List<String> PRODUCT_IDS = Arrays.asList("hairmap_pro_weekly", "hairmap_pro_monthly", "hairmap_pro_yearly");
    private BillingClient billingClient;

    @PluginMethod
    public void manageSubscriptions(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW,
                Uri.parse("https://play.google.com/store/account/subscriptions?package=com.hairmap.app2")));
            call.resolve();
        } catch (Exception ignored) { call.reject("Google Play subscription settings could not open."); }
    }

    @Override
    public void load() {
        billingClient = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(com.android.billingclient.api.PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    private void connect(PluginCall call, Runnable action) {
        if (billingClient == null) {
            call.reject("Google Play Billing is unavailable");
            return;
        }
        if (billingClient.isReady()) {
            action.run();
            return;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(@NonNull BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) action.run();
                else call.reject("Google Play Billing could not connect: " + result.getDebugMessage());
            }
            @Override public void onBillingServiceDisconnected() { }
        });
    }

    @PluginMethod
    public void queryProducts(PluginCall call) {
        connect(call, () -> {
            List<QueryProductDetailsParams.Product> products = new ArrayList<>();
            for (String id : PRODUCT_IDS) products.add(QueryProductDetailsParams.Product.newBuilder()
                .setProductId(id).setProductType(BillingClient.ProductType.SUBS).build());
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(products).build();
            billingClient.queryProductDetailsAsync(params, (result, queryResult) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    call.reject("Could not load Google Play prices: " + result.getDebugMessage());
                    return;
                }
                JSArray items = new JSArray();
                for (ProductDetails product : queryResult.getProductDetailsList()) {
                    List<ProductDetails.SubscriptionOfferDetails> offers = product.getSubscriptionOfferDetails();
                    if (offers == null || offers.isEmpty()) continue;
                    ProductDetails.SubscriptionOfferDetails offer = findBasePlan(offers);
                    if (offer == null) continue;
                    ProductDetails.PricingPhase phase = offer.getPricingPhases().getPricingPhaseList().get(offer.getPricingPhases().getPricingPhaseList().size() - 1);
                    JSObject item = new JSObject();
                    item.put("productId", product.getProductId());
                    item.put("title", product.getTitle());
                    item.put("price", phase.getFormattedPrice());
                    items.put(item);
                }
                JSObject response = new JSObject(); response.put("products", items); call.resolve(response);
            });
        });
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        String productId = call.getString("productId");
        String obfuscatedAccountId = call.getString("obfuscatedAccountId");
        if (productId == null || !PRODUCT_IDS.contains(productId) || obfuscatedAccountId == null || obfuscatedAccountId.length() != 64) {
            call.reject("Invalid HairMap subscription details"); return;
        }
        connect(call, () -> {
            billingClient.queryPurchasesAsync(
                QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(),
                (ownedResult, ownedPurchases) -> {
                    if (ownedResult.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        call.reject("Could not check for an existing HairMap subscription");
                        return;
                    }
                    for (Purchase owned : ownedPurchases) {
                        if (owned.getPurchaseState() == Purchase.PurchaseState.PURCHASED
                            && owned.getProducts().stream().anyMatch(PRODUCT_IDS::contains)) {
                            emitPurchase(owned);
                            call.reject("You already have a HairMap subscription. Restore it or manage it in Google Play.");
                            return;
                        }
                    }
                    QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(Arrays.asList(
                QueryProductDetailsParams.Product.newBuilder().setProductId(productId).setProductType(BillingClient.ProductType.SUBS).build()
            )).build();
            billingClient.queryProductDetailsAsync(params, (result, queryResult) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK || queryResult.getProductDetailsList().isEmpty()) {
                    call.reject("This subscription is not available in Google Play yet"); return;
                }
                ProductDetails details = queryResult.getProductDetailsList().get(0);
                List<ProductDetails.SubscriptionOfferDetails> offers = details.getSubscriptionOfferDetails();
                if (offers == null || offers.isEmpty()) { call.reject("No subscription offer is configured in Google Play"); return; }
                ProductDetails.SubscriptionOfferDetails basePlan = findBasePlan(offers);
                if (basePlan == null) { call.reject("No standard subscription plan is configured in Google Play"); return; }
                BillingFlowParams.ProductDetailsParams productParams = BillingFlowParams.ProductDetailsParams.newBuilder()
                    .setProductDetails(details).setOfferToken(basePlan.getOfferToken()).build();
                Activity activity = getActivity();
                if (activity == null) { call.reject("The app window is unavailable"); return; }
                activity.runOnUiThread(() -> {
                    BillingResult launch = billingClient.launchBillingFlow(activity,
                        BillingFlowParams.newBuilder().setObfuscatedAccountId(obfuscatedAccountId)
                            .setProductDetailsParamsList(Arrays.asList(productParams)).build());
                    if (launch.getResponseCode() == BillingClient.BillingResponseCode.OK) call.resolve();
                    else call.reject("Google Play could not start checkout: " + launch.getDebugMessage());
                });
                    });
                }
            );
        });
    }

    private ProductDetails.SubscriptionOfferDetails findBasePlan(List<ProductDetails.SubscriptionOfferDetails> offers) {
        for (ProductDetails.SubscriptionOfferDetails offer : offers) {
            if (offer.getOfferId() == null) return offer;
        }
        return null;
    }

    @PluginMethod
    public void restorePurchases(PluginCall call) {
        connect(call, () -> billingClient.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(),
            (result, purchases) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { call.reject("Could not restore purchases"); return; }
                JSArray restored = new JSArray();
                for (Purchase purchase : purchases) {
                    restored.put(purchasePayload(purchase));
                    emitPurchase(purchase);
                }
                JSObject response = new JSObject();
                response.put("count", purchases.size());
                response.put("purchases", restored);
                call.resolve(response);
            }
        ));
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, List<Purchase> purchases) {
        if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
            for (Purchase purchase : purchases) emitPurchase(purchase);
        } else if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
            notifyListeners("purchaseCancelled", new JSObject());
        } else if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
            JSObject error = new JSObject(); error.put("message", result.getDebugMessage()); notifyListeners("purchaseError", error);
        }
    }

    private void emitPurchase(Purchase purchase) {
        notifyListeners("purchaseUpdated", purchasePayload(purchase));
    }

    private JSObject purchasePayload(Purchase purchase) {
        JSObject event = new JSObject();
        event.put("purchaseToken", purchase.getPurchaseToken());
        event.put("productIds", new JSArray(purchase.getProducts()));
        event.put("purchaseState", purchase.getPurchaseState());
        return event;
    }
}
