import { InnerLoading } from "./InnerLoading.component";

export interface LoaingProps {
  clasName?: string;
  zIndex?: number;
}

export function Loading(props: LoaingProps) {
  const zIndexStyle = { zIndex: props.zIndex || 99999 };
  return (
    <div style={zIndexStyle} className="loading-container">
      <div className="loading-container-mask" />
      <InnerLoading />
    </div>
  );
}
