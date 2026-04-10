import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: 'consult-call',
})
export class ConsultCallGateway {
  @WebSocketServer()
  server: Server;

  private readonly ADMIN_ROOM = 'admins_online';

  getCustomerRoom(requestId: number) {
    return `consult_customer_${requestId}`;
  }

  getAdminRoom() {
    return this.ADMIN_ROOM;
  }

  @SubscribeMessage('consult_call:join_admin')
  handleJoinAdmin(@ConnectedSocket() client: Socket) {
    client.join(this.ADMIN_ROOM);
    return { success: true };
  }

  @SubscribeMessage('consult_call:join_customer')
  handleJoinCustomer(
    @MessageBody() body: { requestId: number },
    @ConnectedSocket() client: Socket,
  ) {
    if (!body?.requestId) {
      return { success: false, message: 'Thiếu requestId' };
    }

    client.join(this.getCustomerRoom(body.requestId));
    return { success: true };
  }

  notifyAdminsNewRequest(payload: any) {
    this.server.to(this.ADMIN_ROOM).emit('consult_call:new', payload);
  }

  notifyAdminsUpdated(payload: any) {
    this.server.to(this.ADMIN_ROOM).emit('consult_call:updated', payload);
  }

  notifyAdminsCancelled(payload: any) {
    this.server.to(this.ADMIN_ROOM).emit('consult_call:cancelled', payload);
  }

  notifyCustomerAccepted(requestId: number, payload: any) {
    this.server
      .to(this.getCustomerRoom(requestId))
      .emit('consult_call:accepted', payload);
  }

  notifyCustomerRejected(requestId: number, payload: any) {
    this.server
      .to(this.getCustomerRoom(requestId))
      .emit('consult_call:rejected', payload);
  }

  notifyCustomerEnded(requestId: number, payload: any) {
    this.server
      .to(this.getCustomerRoom(requestId))
      .emit('consult_call:ended', payload);
  }

  notifyCustomerCancelled(requestId: number, payload: any) {
    this.server
      .to(this.getCustomerRoom(requestId))
      .emit('consult_call:cancelled', payload);
  }
}
