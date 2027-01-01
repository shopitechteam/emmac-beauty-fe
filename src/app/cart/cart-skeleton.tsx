import { PackageCheck, ShieldCheck, ShoppingBag, Trash2, Truck } from "lucide-react";
import type { ReactNode } from "react";

/** Placeholder text, drawn as a soft bar exactly as tall and wide as the real text. */
function Bone({ children }: { children: ReactNode }) {
  return (
    <span className="animate-pulse rounded bg-emmac-line box-decoration-clone text-transparent! select-none motion-reduce:animate-none">
      {children}
    </span>
  );
}

function OpeningLabel() {
  return (
    <>
      Opening your bag
      <span className="flex items-end gap-1">
        {[0, 120, 240].map((delay) => (
          <span
            key={delay}
            className="size-1.5 animate-bounce rounded-full bg-current motion-reduce:animate-none"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
    </>
  );
}

/** The bag while it loads. It uses the bag's own classes, so nothing moves when the items arrive. */
export function CartSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">
        Opening your bag…
      </p>
      <div className="cart-delivery-progress" aria-hidden="true">
        <Truck size={19} />
        <span>
          <Bone>Free delivery in Nyahururu, Nyeri, Nakuru, Rumuruti, Ol Kalou and Gilgil</Bone>
        </span>
        <div className="cart-progress-track" />
      </div>
      <div className="flow-grid" aria-hidden="true">
        <div className="flow-items">
          {["Coffee Body Scrub", "Daily Cream"].map((name) => (
            <div className="flow-cart-item" key={name}>
              <div className="flow-cart-image animate-pulse motion-reduce:animate-none" />
              <div className="flow-cart-copy">
                <span className="eyebrow">
                  <Bone>Emmac Beauty</Bone>
                </span>
                <h2>
                  <Bone>{name}</Bone>
                </h2>
                <p>
                  <Bone>200 ml</Bone>
                </p>
              </div>
              <strong className="flow-cart-price">
                <Bone>KSh 1,200</Bone>
              </strong>
              <div className="flow-cart-actions">
                <div className="quantity-control animate-pulse motion-reduce:animate-none max-[760px]:w-28!" />
                <span className="flow-remove opacity-40">
                  <Trash2 size={17} /> <span>Remove</span>
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="flow-summary">
          <h2>Order summary</h2>
          <div>
            <span>Subtotal</span>
            <strong>
              <Bone>KSh 2,400</Bone>
            </strong>
          </div>
          <div>
            <span>Delivery</span>
            <span>Choose at checkout</span>
          </div>
          <div className="flow-summary-total">
            <strong>Subtotal</strong>
            <strong>
              <Bone>KSh 2,400</Bone>
            </strong>
          </div>
          <span className="button button-dark full-width">
            <OpeningLabel />
          </span>
          <p>Delivery options and your final total appear at checkout.</p>
          <div className="flow-summary-trust">
            <span>
              <ShieldCheck size={17} /> Secure checkout
            </span>
            <span>
              <PackageCheck size={17} /> Delivery across Kenya
            </span>
          </div>
        </div>
      </div>
      <div className="cart-checkout-pill" aria-hidden="true">
        <ShoppingBag size={21} /> <OpeningLabel />
      </div>
    </>
  );
}
