import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial } from 'typeorm';
import { User, UserRole } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Driver } from '../drivers/entities/driver.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    // Mapear DTO a entidad User
    const userData: DeepPartial<User> = {
      nombre: createUserDto.nombre,
      email: createUserDto.email,
      password: createUserDto.password,
      rol: createUserDto.rol as UserRole,
      // Agregar otros campos si son necesarios
    };

    // Crear y guardar el usuario
    const user = this.userRepository.create(userData);
    const savedUser = await this.userRepository.save(user);

    // Si es repartidor, crear registro de conductor
    if (savedUser.rol === UserRole.REPARTIDOR) {
      await this.createDriverForUser(savedUser);
    }

    return savedUser;
  }

  private async createDriverForUser(user: User): Promise<void> {
    const driverData = {
      userId: user.id,
      nombre: user.nombre,
      email: user.email,
      disponible: true,
      calificacion: 0,
      gananciasTotales: 0,
      tipoVehiculo: null,
      placa: null,
      marca: null,
      modelo: null,
      color: null,
      anio: null,
    };

    const driver = this.driverRepository.create(driverData);
    await this.driverRepository.save(driver);
  }

  async findAll(): Promise<User[]> {
    return await this.userRepository.find();
  }

  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }
    return user;
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    Object.assign(user, updateUserDto);
    return await this.userRepository.save(user);
  }

  async remove(id: number): Promise<{ message: string }> {
    const user = await this.findOne(id);
    await this.userRepository.remove(user);
    return { message: `Usuario ${id} eliminado` };
  }

  async findDriverByUserId(userId: number): Promise<Driver | null> {
    return await this.driverRepository.findOne({ where: { userId } });
  }
}
