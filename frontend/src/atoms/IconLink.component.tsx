import { SyntheticEvent } from "react";
import cx from 'classnames';
import { generateId } from '../utils/common.utils';
import { Tooltip } from 'primereact/tooltip';

type IconLinkProps = {
    className?: string;
    tooltip?: string;
    icon: string;
    onClick: (event: any) => void;
    severity?: string;
};

export const IconLink = (props: IconLinkProps) => {
    const handleClick = (event: SyntheticEvent) => {
        event.stopPropagation();
        props.onClick && props.onClick(event);
    }
    return (
        <>
            <span
                className={cx("mis-icon-link", (props.severity) ? `mis-icon-link--${props.severity}` : null, props.className)}
                onClick={handleClick}
                title={props.tooltip} >
                <i className={cx(props.icon)}></i>
            </span>
        </>
    )
}