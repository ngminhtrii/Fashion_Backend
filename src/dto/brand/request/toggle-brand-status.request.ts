import { IsBoolean } from "class-validator";
import { FieldLabels, ValidationMessages as V } from "../../../common/constants/validation-messages.vi";

export class ToggleBrandStatusRequest {
  @IsBoolean({ message: V.boolean(FieldLabels.isActive) })
  isActive!: boolean;
}
